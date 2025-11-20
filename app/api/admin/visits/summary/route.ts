import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";

function getSince(range?: string) {
  const now = new Date();
  const map: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };
  const days = map[range || "30d"] || 30;
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return since.toISOString();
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
  const sinceIso = getSince(range);

  // 1) Aggregate counts by recipe_id from recipe_visits
  const { data: counts, error: countsError } = await supabase
    .from("recipe_visits")
    .select("recipe_id, visited_at")
    .gte("visited_at", sinceIso);

  if (countsError) {
    // Fallback: if recipe_visits table doesn't exist yet, return empty
    return NextResponse.json({ recipes: [], note: "No visit events yet" });
  }

  const recipeIdToCount: Record<string, number> = {};
  for (const row of counts || []) {
    const rid = (row as any).recipe_id as string;
    recipeIdToCount[rid] = (recipeIdToCount[rid] || 0) + 1;
  }

  const recipeIds = Object.keys(recipeIdToCount);
  if (recipeIds.length === 0) {
    return NextResponse.json({ recipes: [] });
  }

  // 2) Fetch recipe details
  const { data: recipesData, error: recipesError } = await supabase
    .from("recipes")
    .select("id, title, image")
    .in("id", recipeIds);

  if (recipesError) {
    return NextResponse.json({ error: recipesError.message }, { status: 500 });
  }

  const merged = (recipesData || []).map(r => ({
    id: r.id,
    title: (r as any).title,
    image: (r as any).image,
    visit_count: recipeIdToCount[r.id] || 0,
  }));

  merged.sort((a, b) => b.visit_count - a.visit_count);

  return NextResponse.json({ recipes: merged });
}


