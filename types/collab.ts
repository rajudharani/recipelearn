"use client";

export interface CollabSession {
  session_id: string;
  recipe_id: string;
  current_step: number;
  host_id: string;
  guest_id?: string | null;
  status: "active" | "paused" | "completed";
  step_timer_seconds: number;
  step_started_at: string | null;
  global_started_at: string | null;
  host_status?: string | null;
  guest_status?: string | null;
  last_action_by?: string | null;
  last_updated_at?: string | null;
}

export type CollabAction =
  | "NEXT_STEP"
  | "PREV_STEP"
  | "PAUSE"
  | "RESUME"
  | "RESET_TIMER"
  | "STATUS_UPDATE";

export interface CollabSessionUpdate {
  current_step?: number;
  status?: CollabSession["status"];
  step_started_at?: string | null;
  step_timer_seconds?: number;
  host_status?: string | null;
  guest_status?: string | null;
  guest_id?: string | null;
  last_action_by?: string | null;
  last_updated_at?: string | null;
}

export interface CollabRealtimeEvent<T = CollabSession> {
  type: "init" | "postgres_changes" | "broadcast" | "presence";
  payload: T;
}

