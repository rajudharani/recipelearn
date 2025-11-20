"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Phone, PhoneOff, Video, Mic } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";

interface VideoCallProps {
  sessionId: string;
  userId: string;
  isHost: boolean;
}

type SignalPayload =
  | { type: "offer"; offer: RTCSessionDescriptionInit; from: string }
  | { type: "answer"; answer: RTCSessionDescriptionInit; from: string }
  | { type: "ice-candidate"; candidate: RTCIceCandidateInit; from: string }
  | { type: "end"; from: string };

const iceServers: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export default function VideoCall({ sessionId, userId, isHost }: VideoCallProps) {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const cleanupPeerConnection = useCallback(() => {
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  }, []);

  const stopLocalStream = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, []);

  const sendSignal = useCallback(
    async (payload: Omit<SignalPayload, "from">) => {
      if (!channelRef.current) return;
      await channelRef.current.send({
        type: "broadcast",
        event: "signal",
        payload: { ...payload, from: userId },
      });
    },
    [userId]
  );

  const attachLocalStream = useCallback((pc: RTCPeerConnection) => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const existingTracks = pc.getSenders().map((sender) => sender.track);
    stream.getTracks().forEach((track) => {
      if (!existingTracks.includes(track)) {
        pc.addTrack(track, stream);
      }
    });
  }, []);

  const ensurePeerConnection = useCallback(() => {
    if (peerConnectionRef.current) return peerConnectionRef.current;
    const pc = new RTCPeerConnection({ iceServers });
    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteVideoRef.current && remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
    };
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({ type: "ice-candidate", candidate: event.candidate.toJSON() });
      }
    };
    peerConnectionRef.current = pc;
    attachLocalStream(pc);
    return pc;
  }, [attachLocalStream, sendSignal]);

  const ensureLocalStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    if (typeof navigator === "undefined" || !navigator.mediaDevices) {
      throw new Error("Media devices unavailable in this environment.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }
    setIsVideoOn(true);
    setIsAudioOn(true);
    return stream;
  }, []);

  const handleRemoteHangup = useCallback(() => {
    cleanupPeerConnection();
    stopLocalStream();
    setIsCallActive(false);
    setStatusMessage("Partner ended the call.");
  }, [cleanupPeerConnection, stopLocalStream]);

  const handleSignal = useCallback(
    async (payload?: SignalPayload) => {
      if (!payload || payload.from === userId) return;
      try {
        if (payload.type === "end") {
          handleRemoteHangup();
          return;
        }

        const stream = localStreamRef.current || (await ensureLocalStream());
        if (stream && localVideoRef.current && !localVideoRef.current.srcObject) {
          localVideoRef.current.srcObject = stream;
        }
        const pc = ensurePeerConnection();

        switch (payload.type) {
          case "offer": {
            await pc.setRemoteDescription(payload.offer);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal({ type: "answer", answer });
            setIsCallActive(true);
            setStatusMessage(null);
            break;
          }
          case "answer": {
            if (!pc.currentRemoteDescription) {
              await pc.setRemoteDescription(payload.answer);
            }
            setIsCallActive(true);
            setStatusMessage(null);
            break;
          }
          case "ice-candidate": {
            if (pc) {
              try {
                await pc.addIceCandidate(payload.candidate);
              } catch (err) {
                console.warn("Failed to add ICE candidate", err);
              }
            }
            break;
          }
          default:
            break;
        }
      } catch (error) {
        console.error("handleSignal error", error);
        setStatusMessage("Unable to join call. Check camera/microphone permissions.");
      }
    },
    [userId, ensureLocalStream, ensurePeerConnection, sendSignal, handleRemoteHangup]
  );

  useEffect(() => {
    const channel = supabase.channel(`video-call-${sessionId}`, {
      config: { broadcast: { ack: true } },
    });
    channelRef.current = channel;

    channel.on("broadcast", { event: "signal" }, (payload) => {
      handleSignal(payload.payload as SignalPayload);
    });

    channel.subscribe((status) => {
      if (status === "CHANNEL_ERROR") {
        setStatusMessage("Cannot connect to signaling server.");
      }
    });

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
      handleRemoteHangup();
    };
  }, [sessionId, handleSignal, handleRemoteHangup]);

  const startCall = async () => {
    if (isStarting) return;
    setStatusMessage(null);
    setIsStarting(true);
    try {
      await ensureLocalStream();
      const pc = ensurePeerConnection();
      attachLocalStream(pc);

      if (isHost) {
        const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
        await pc.setLocalDescription(offer);
        await sendSignal({ type: "offer", offer });
      } else {
        // Let host know this client is ready by sending an empty ICE message?
        setStatusMessage("Waiting for host to connect…");
      }
      setIsCallActive(true);
    } catch (error) {
      console.error(error);
      setStatusMessage("Unable to access camera or microphone.");
    } finally {
      setIsStarting(false);
    };
  };

  const endCall = async () => {
    await sendSignal({ type: "end" });
    handleRemoteHangup();
  };

  const toggleVideo = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !isVideoOn;
    });
    setIsVideoOn((prev) => !prev);
  };

  const toggleAudio = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !isAudioOn;
    });
    setIsAudioOn((prev) => !prev);
  };

  if (!isCallActive) {
    return (
      <div className="rounded-3xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
        <p className="text-xs uppercase tracking-[0.4em] text-gray-400">
          Video Call
        </p>
        <button
          onClick={startCall}
          disabled={isStarting}
          className="w-full rounded-2xl bg-green-500 px-4 py-3 text-sm font-semibold text-white hover:bg-green-600 disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <Phone size={18} />
          {isStarting ? "Starting…" : "Start Video Call"}
        </button>
        <p className="text-[11px] text-gray-400 text-center">
          Session {sessionId.slice(0, 6)} · {isHost ? "Host" : "Guest"}
        </p>
        {statusMessage && (
          <p className="text-xs text-red-500 text-center">{statusMessage}</p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
      <div className="flex items-center justify-between text-xs uppercase tracking-[0.3em] text-gray-400">
        <span>Video Call</span>
        <span>{isHost ? "Host view" : "Guest view"}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs text-gray-600">
        <div className="relative rounded-2xl bg-gray-900 aspect-video overflow-hidden">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          {!isVideoOn && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-white text-sm">
              Video Off
            </div>
          )}
          <div className="absolute bottom-2 left-2 text-white text-[11px] px-2 py-1 rounded bg-black/40">
            You
          </div>
        </div>
        <div className="relative rounded-2xl bg-gray-900 aspect-video overflow-hidden">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <div className="absolute bottom-2 left-2 text-white text-[11px] px-2 py-1 rounded bg-black/40">
            Partner
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={toggleVideo}
          className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold flex items-center justify-center gap-2 ${
            isVideoOn ? "bg-gray-200 text-gray-800" : "bg-red-500 text-white"
          }`}
        >
          <Video size={16} />
          {isVideoOn ? "Video On" : "Video Off"}
        </button>
        <button
          onClick={toggleAudio}
          className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold flex items-center justify-center gap-2 ${
            isAudioOn ? "bg-gray-200 text-gray-800" : "bg-red-500 text-white"
          }`}
        >
          <Mic size={16} />
          {isAudioOn ? "Mic On" : "Mic Off"}
        </button>
        <button
          onClick={endCall}
          className="flex-1 rounded-xl bg-red-500 px-3 py-2 text-sm font-semibold text-white hover:bg-red-600 flex items-center justify-center gap-2"
        >
          <PhoneOff size={16} />
          End
        </button>
      </div>

      {statusMessage && (
        <p className="text-xs text-center text-red-500">{statusMessage}</p>
      )}
    </div>
  );
}

