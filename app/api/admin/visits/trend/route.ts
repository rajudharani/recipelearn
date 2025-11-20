import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";

function getDays(range?: string) {
  const map: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };
  return map[range || "30d"] || 30;
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions as any);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const isAdminEmail = (session.user?.email || "").toLowerCase() === adminEmail;
  if (session.user?.role !== "admin" && !isAdminEmail) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "30d";
  const days = getDays(range);
  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const { data, error } = await supabase
    .from("recipe_visits")
    .select("visited_at, recipe_id")
    .gte("visited_at", since.toISOString());

  if (error) {
    return NextResponse.json({ series: [], note: "No visit events yet" });
  }

  // build daily buckets: YYYY-MM-DD -> count
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const labels: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    labels.push(fmt(d));
  }
  const totals: Record<string, number> = {};
  for (const l of labels) totals[l] = 0;

  for (const row of data || []) {
    const dateStr = fmt(new Date((row as any).visited_at));
    if (dateStr in totals) totals[dateStr] += 1;
  }

  const series = labels.map(d => ({ date: d, count: totals[d] || 0 }));
  return NextResponse.json({ series, range });
}


