"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { supabase } from "@/lib/supabaseClient";
import { nanoid } from "nanoid";

interface CollaborativeModalProps {
  recipeId: string;
  recipeTitle: string;
  onClose: () => void;
  onSessionCreated: (sessionId: string) => void;
}

export default function CollaborativeModal({
  recipeId,
  recipeTitle,
  onClose,
  onSessionCreated,
}: CollaborativeModalProps) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const userId = session?.user?.id;

  const createSession = async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    const sessionId = nanoid(10);
    const now = new Date().toISOString();
    const { error } = await supabase.from("collab_sessions").insert({
      session_id: sessionId,
      recipe_id: recipeId,
      current_step: 0,
      host_id: userId,
      status: "active",
      step_timer_seconds: 0,
      step_started_at: null,
      global_started_at: now,
      host_status: "Ready to cook",
      guest_status: "Waiting to join",
      last_action_by: userId,
      last_updated_at: now,
    });
    if (error) {
      console.error("Supabase create session error:", error);
      setError(error.message || "Unable to create session. Please try again.");
    } else {
      const url = `${window.location.origin}/recipes/${recipeId}/collab/${sessionId}`;
      setShareUrl(url);
      onSessionCreated(sessionId);
    }
    setLoading(false);
  };

  const handleJoin = async () => {
    if (!joinCode.trim() || !userId) return;
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("collab_sessions")
      .select("*")
      .eq("session_id", joinCode.trim())
      .single();
    if (error || !data) {
      console.error("Supabase join lookup error:", error);
      setError(error?.message || "Session not found.");
      setLoading(false);
      return;
    }
    if (data.host_id === userId || data.guest_id === userId) {
      onSessionCreated(joinCode.trim());
      setLoading(false);
      return;
    }
    if (data.guest_id) {
      setError("Session already has two cooks.");
      setLoading(false);
      return;
    }
    const { error: joinError } = await supabase
      .from("collab_sessions")
      .update({
        guest_id: userId,
        guest_status: "Joined the kitchen",
        last_action_by: userId,
        last_updated_at: new Date().toISOString(),
      })
      .eq("session_id", joinCode.trim());
    if (joinError) {
      console.error("Supabase join error:", joinError);
      setError(joinError.message || "Unable to join session.");
      setLoading(false);
      return;
    }

    onSessionCreated(joinCode.trim());
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60]">
      <div className="bg-white rounded-3xl shadow-2xl w-[90%] max-w-lg p-8 space-y-6 relative overflow-hidden">
        <button
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-800"
          onClick={onClose}
        >
          ✕
        </button>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-yellow-500">
            Collaborative mode
          </p>
          <h2 className="text-3xl font-extrabold text-gray-900 leading-snug">
            Cook “{recipeTitle}” together in real-time
          </h2>
          <p className="text-gray-600">
            Start a shared session or join a partner. Actions, timers and
            statuses sync instantly via Supabase Realtime.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {shareUrl ? (
          <div className="rounded-2xl border border-dashed border-yellow-300 bg-yellow-50 p-4">
            <p className="text-sm text-gray-700 mb-2">
              Share this link with your cooking partner:
            </p>
            <div className="flex items-center gap-2">
              <input
                value={shareUrl}
                readOnly
                className="flex-1 bg-white rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl);
                }}
                className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800"
              >
                Copy
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-gray-50 p-4 space-y-3">
            <button
              onClick={createSession}
              disabled={!userId || loading}
              className="w-full rounded-2xl bg-gradient-to-r from-yellow-400 to-yellow-300 py-3 text-base font-semibold text-gray-900 shadow-lg hover:from-yellow-300 hover:to-yellow-200 disabled:opacity-50"
            >
              {loading ? "Creating session..." : "Start a new session"}
            </button>
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200"></div>
              <span className="text-xs uppercase tracking-[0.4em] text-gray-400">
                or
              </span>
              <div className="h-px flex-1 bg-gray-200"></div>
            </div>
            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter partner code"
                className="flex-1 rounded-2xl border border-gray-200 px-4 py-2 text-sm"
              />
              <button
                onClick={handleJoin}
                disabled={loading || !joinCode.trim()}
                className="rounded-2xl bg-gray-900 text-yellow-200 px-4 py-2 text-sm font-semibold hover:bg-gray-800 disabled:opacity-50"
              >
                Join
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Only logged-in, approved users can join collaborative cooking.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

