"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useCollabSession } from "@/hooks/useCollabSession";
import VideoCall from "@/components/collab/VideoCall";

interface Step {
  title: string;
  desc: string;
  img?: string;
  timerSeconds?: number;
}

interface Recipe {
  id: string;
  title: string;
  description: string;
  image: string;
  steps?: Step[];
}

function CollabSessionView() {
  const params = useParams<{ id: string; sessionId: string }>();
  const { data: authSession, status } = useSession();
  const router = useRouter();

  const recipeId = params?.id;
  const sessionId = params?.sessionId;
  const userId = authSession?.user?.id;

  const { session, loading, error, isHost, isGuest, updateSession } =
    useCollabSession(sessionId || null, userId);

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [timerRemaining, setTimerRemaining] = useState<number>(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  const currentStep = useMemo(() => {
    if (!session || !recipe?.steps) return null;
    return recipe.steps[session.current_step] || null;
  }, [session, recipe]);

  const partnerStatus = useMemo(() => {
    if (!session || !userId) return null;
    const isCurrentHost = session.host_id === userId;
    return isCurrentHost ? session.guest_status : session.host_status;
  }, [session, userId]);

  useEffect(() => {
    if (!recipeId) return;
    let cancelled = false;
    const loadRecipe = async () => {
      const { data } = await supabase
        .from("recipes")
        .select("*")
        .eq("id", recipeId)
        .single();
      if (!cancelled) setRecipe((data || null) as Recipe | null);
    };
    loadRecipe();
    return () => {
      cancelled = true;
    };
  }, [recipeId]);

  useEffect(() => {
    if (!session || !userId) return;
    if (session.host_id !== userId && session.guest_id !== userId && !session.guest_id) {
      supabase
        .from("collab_sessions")
        .update({
          guest_id: userId,
          guest_status: "Joined the kitchen",
          last_action_by: userId,
          last_updated_at: new Date().toISOString(),
        })
        .eq("session_id", session.session_id);
    }
  }, [session, userId]);

  useEffect(() => {
    if (!session || !session.step_started_at) {
      setTimerRemaining(0);
      return;
    }
    const duration =
      session.step_timer_seconds || currentStep?.timerSeconds || 0;
    if (!duration) {
      setTimerRemaining(0);
      return;
    }
    const start = new Date(session.step_started_at).getTime();
    const tick = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      setTimerRemaining(Math.max(duration - elapsed, 0));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session, currentStep]);

  if (status === "loading" || loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-lg font-semibold text-gray-600">
        Connecting to collaborative kitchen…
      </div>
    );
  }

  if (!userId) {
    router.push("/login");
    return null;
  }

  if (error || !session) {
    return (
      <div className="max-w-xl mx-auto text-center py-16">
        <p className="text-xl font-semibold text-red-500">
          {error || "Collaborative session not found."}
        </p>
        <Link
          href={`/recipes/${recipeId}`}
          className="mt-4 inline-flex rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-yellow-200"
        >
          Back to recipe
        </Link>
      </div>
    );
  }

  const totalSteps = recipe?.steps?.length || 0;

  const handleAction = async (action: "NEXT" | "PREV") => {
    if (!recipe?.steps) return;
    const delta = action === "NEXT" ? 1 : -1;
    const nextStep = session.current_step + delta;
    if (nextStep < 0 || nextStep >= recipe.steps.length) return;
    const result = await updateSession({
      current_step: nextStep,
      step_started_at: new Date().toISOString(),
      step_timer_seconds: recipe.steps[nextStep]?.timerSeconds || 0,
      status: "active",
    });
    setActionError(result.error || null);
  };

  const handlePause = async () => {
    const result = await updateSession({
      status: session.status === "paused" ? "active" : "paused",
    });
    setActionError(result.error || null);
  };

  const handleStatusUpdate = async () => {
    if (!statusMessage.trim()) return;
    if (!session || !userId) return;
    const payload =
      session.host_id === userId
        ? { host_status: statusMessage.trim() }
        : { guest_status: statusMessage.trim() };
    const result = await updateSession(payload);
    setActionError(result.error || null);
    if (!result.error) {
      setStatusMessage("");
    }
  };

  const handleCopyInvite = () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/recipes/${recipeId}/collab/${session.session_id}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => setCopyState("copied"))
        .catch(() => {
          setCopyState("error");
          window.prompt("Copy this session link:", shareUrl);
        });
    } else {
      window.prompt("Copy this session link:", shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-100 pb-16">
      <div className="max-w-6xl mx-auto px-6 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-gray-400">
              Collaborative mode
            </p>
            <h1 className="text-3xl font-extrabold text-gray-900">
              {recipe?.title}
            </h1>
            <p className="text-gray-600">
              Session ID: <span className="font-semibold">{session.session_id}</span>
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href={`/recipes/${recipeId}`}
              className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              Exit Session
            </Link>
            <button
              onClick={handlePause}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                session.status === "paused"
                  ? "bg-green-500 text-white"
                  : "bg-gray-900 text-yellow-200"
              }`}
            >
              {session.status === "paused" ? "Resume" : "Pause"}
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-3xl bg-white shadow-lg border border-yellow-100 p-5 flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[240px]">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400">
              Invite partner
            </p>
            <p className="text-sm text-gray-600">
              Share this code or link so your partner can join instantly.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 flex-1 min-w-[240px]">
            <div className="flex-1 rounded-2xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 bg-gray-50">
              {session.session_id}
            </div>
            <button
              onClick={handleCopyInvite}
              className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                copyState === "copied"
                  ? "bg-green-500 text-white"
                  : "bg-gray-900 text-yellow-200 hover:bg-gray-800"
              }`}
            >
              {copyState === "copied"
                ? "Copied!"
                : copyState === "error"
                ? "Copy failed"
                : "Copy link"}
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[2fr,1fr] gap-6">
          <div className="rounded-3xl bg-white shadow-xl border border-gray-100 p-6 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-yellow-100 rounded-full blur-2xl"></div>
            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-gray-100 rounded-full blur-3xl"></div>
            <div className="relative z-10 space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-yellow-500">
                Step {session.current_step + 1} / {totalSteps}
              </p>
              <h2 className="text-2xl font-bold text-gray-900">
                {currentStep?.title || "Waiting for steps"}
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {currentStep?.desc || "Add steps to this recipe to start cooking."}
              </p>

              {currentStep?.img && (
                <div className="rounded-2xl overflow-hidden shadow-lg mt-4 max-w-3xl mx-auto">
                  <Image
                    src={currentStep.img}
                    alt={currentStep.title}
                    width={900}
                    height={500}
                    className="w-full h-auto max-h-[420px] object-contain"
                    sizes="(max-width: 768px) 100vw, 700px"
                  />
                </div>
              )}

              <div className="pt-4">
                <VideoCall
                  sessionId={session.session_id}
                  userId={userId}
                  isHost={isHost}
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-4">
                <button
                  onClick={() => handleAction("PREV")}
                  className="rounded-2xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                  disabled={session.current_step === 0}
                >
                  Previous
                </button>
                <button
                  onClick={() => handleAction("NEXT")}
                  className="rounded-2xl bg-gray-900 px-6 py-2 text-sm font-semibold text-yellow-200 hover:bg-gray-800 disabled:opacity-40"
                  disabled={
                    !recipe?.steps ||
                    session.current_step >= recipe.steps.length - 1
                  }
                >
                  Next Step
                </button>
              </div>
              {actionError && (
                <div className="mt-4 rounded-2xl bg-red-50 text-red-600 text-sm px-4 py-3">
                  {actionError}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl bg-white shadow-lg border border-gray-100 p-5">
              <p className="text-xs uppercase tracking-[0.4em] text-gray-400 mb-2">
                Partner
              </p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center text-lg font-bold text-yellow-700 animate-pulse">
                  👥
                </div>
                <div>
                  <p className="text-sm text-gray-500">
                    {isHost ? "Guest" : "Host"} update
                  </p>
                  <p className="text-base font-semibold text-gray-900">
                    {partnerStatus || "Waiting for partner…"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white shadow-lg border border-gray-100 p-5 space-y-4">
              <p className="text-xs uppercase tracking-[0.4em] text-gray-400">
                Share status
              </p>
              <div className="flex flex-col gap-3">
                <input
                  value={statusMessage}
                  onChange={(e) => setStatusMessage(e.target.value)}
                  placeholder="Let your partner know what you're doing…"
                  className="rounded-2xl border border-gray-200 px-4 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  {["Chopping veggies", "Simmering sauce", "Ready for next"].map(
                    (preset) => (
                      <button
                        key={preset}
                        onClick={() => setStatusMessage(preset)}
                        className="px-3 py-1.5 rounded-full border border-gray-200 text-xs text-gray-600 hover:bg-gray-50"
                      >
                        {preset}
                      </button>
                    )
                  )}
                </div>
                <button
                  onClick={handleStatusUpdate}
                  className="rounded-2xl bg-gradient-to-r from-yellow-400 to-yellow-300 py-2 text-sm font-semibold text-gray-900"
                >
                  Send update
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
              <p className="text-xs uppercase tracking-[0.4em] text-gray-400">
                Timer
              </p>
              {timerRemaining > 0 ? (
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full border-4 border-yellow-400 flex items-center justify-center text-lg font-bold text-gray-900 animate-spin-slow">
                    ⏱️
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Remaining</p>
                    <p className="text-2xl font-extrabold text-gray-900">
                      {Math.floor(timerRemaining / 60)
                        .toString()
                        .padStart(2, "0")}
                      :
                      {(timerRemaining % 60).toString().padStart(2, "0")}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  No timer running. Start a timer by selecting a step with a
                  duration.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CollabSessionPage() {
  return (
    <ProtectedRoute>
      <CollabSessionView />
    </ProtectedRoute>
  );
}

