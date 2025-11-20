"use server";

import { nanoid } from "nanoid";
import { supabase } from "./supabaseClient";
import { CollabSession, CollabSessionUpdate } from "@/types/collab";

export async function createCollabSession(params: {
  recipeId: string;
  userId: string;
}) {
  const sessionId = nanoid(10);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("collab_sessions")
    .insert({
      session_id: sessionId,
      recipe_id: params.recipeId,
      current_step: 0,
      host_id: params.userId,
      status: "active",
      step_timer_seconds: 0,
      step_started_at: null,
      global_started_at: now,
      last_action_by: params.userId,
      last_updated_at: now,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as CollabSession;
}

export async function joinCollabSession(
  sessionId: string,
  userId: string
): Promise<CollabSession> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("collab_sessions")
    .update({
      guest_id: userId,
      last_action_by: userId,
      last_updated_at: now,
    })
    .eq("session_id", sessionId)
    .select()
    .single();
  if (error || !data) {
    throw error || new Error("Session not found");
  }
  return data as CollabSession;
}

export async function fetchCollabSession(sessionId: string) {
  const { data, error } = await supabase
    .from("collab_sessions")
    .select("*")
    .eq("session_id", sessionId)
    .single();
  if (error || !data) {
    throw error || new Error("Session not found");
  }
  return data as CollabSession;
}

export async function updateCollabSession(
  sessionId: string,
  updates: CollabSessionUpdate
) {
  const { data, error } = await supabase
    .from("collab_sessions")
    .update(updates)
    .eq("session_id", sessionId)
    .select()
    .single();
  if (error || !data) {
    throw error || new Error("Unable to update session");
  }
  return data as CollabSession;
}

