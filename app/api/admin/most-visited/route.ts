import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";

export async function GET() {
  try {
    // Check if user is admin
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@example.com").toLowerCase();
    const isAdminEmail = (session.user?.email || "").toLowerCase() === adminEmail;
    
    if (session.user?.role !== "admin" && !isAdminEmail) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch recipes ordered by visit_count descending
    const { data, error } = await supabase
      .from("recipes")
      .select("id, title, visit_count, image")
      .order("visit_count", { ascending: false, nullsFirst: false })
      .limit(50); // Limit to top 50 most visited

    if (error) {
      console.error("Error fetching most visited recipes:", error);
      return NextResponse.json({ 
        error: error.message,
        message: "Make sure 'visit_count' column exists in recipes table."
      }, { status: 500 });
    }

    // Filter out recipes with null or 0 visit_count and format the response
    const mostVisited = (data || [])
      .filter(recipe => recipe.visit_count && recipe.visit_count > 0)
      .map(recipe => ({
        id: recipe.id,
        title: recipe.title,
        visit_count: recipe.visit_count || 0,
        image: recipe.image
      }));

    return NextResponse.json({ recipes: mostVisited });
  } catch (error: any) {
    console.error("Error in most visited API:", error);
    return NextResponse.json({ 
      error: error.message || "Internal server error" 
    }, { status: 500 });
  }
}

