"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { CollabSession, CollabSessionUpdate } from "@/types/collab";

export function useCollabSession(sessionId: string | null, userId?: string) {
  const [session, setSession] = useState<CollabSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    const loadSession = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("collab_sessions")
        .select("*")
        .eq("session_id", sessionId)
        .single();
      if (error || !data) {
        if (!cancelled) setError("Session not found");
      } else if (!cancelled) {
        setSession(data as CollabSession);
        setError(null);
      }
      if (!cancelled) setLoading(false);
    };
    loadSession();

    const channel = supabase
      .channel(`collab_session:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "collab_sessions",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          if (payload.new) {
            setSession(payload.new as CollabSession);
          }
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          setError("Realtime connection failed");
        }
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  const isHost = useMemo(
    () => session && userId ? session.host_id === userId : false,
    [session, userId]
  );
  const isGuest = useMemo(
    () => session && userId ? session.guest_id === userId : false,
    [session, userId]
  );

  const updateSession = async (updates: CollabSessionUpdate) => {
    if (!sessionId) {
      return { error: "Missing session" };
    }
    const { data, error } = await supabase
      .from("collab_sessions")
      .update({
        ...updates,
        last_updated_at: new Date().toISOString(),
        last_action_by: userId || null,
      })
      .eq("session_id", sessionId)
      .select("*")
      .single();

    if (!error && data) {
      setSession(data as CollabSession);
    }

    return { error: error?.message };
  };

  return {
    session,
    loading,
    error,
    isHost,
    isGuest,
    updateSession,
  };
}

