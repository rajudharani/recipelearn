import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function POST(req: Request, context: { params: any }) {
  try {
    const params = await context.params;
    const id = params.id;
    
    if (!id) {
      return NextResponse.json({ error: "Recipe ID is required" }, { status: 400 });
    }

    // Insert visit event for time-based analytics (requires recipe_visits table)
    try {
      await supabase
        .from("recipe_visits")
        .insert([{ recipe_id: id, visited_at: new Date().toISOString() }]);
    } catch (e) {
      // Swallow error so a missing table doesn't break UX; admin can add it later
      console.warn("recipe_visits insert skipped:", e);
    }

    // First, try to get the current recipe to check if visit_count exists
    const { data: recipe, error: fetchError } = await supabase
      .from("recipes")
      .select("visit_count")
      .eq("id", id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 is "not found" error, which is okay for new recipes
      console.error("Error fetching recipe:", fetchError);
    }

    const currentVisitCount = recipe?.visit_count || 0;

    // Update the visit count
    const { data, error } = await supabase
      .from("recipes")
      .update({ visit_count: currentVisitCount + 1 })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      // If update fails, try to insert visit_count if it doesn't exist
      // This handles the case where the column might not exist yet
      console.error("Error updating visit count:", error);
      return NextResponse.json({ 
        error: error.message,
        message: "Visit tracking failed. Make sure 'visit_count' column exists in recipes table."
      }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      visit_count: data.visit_count 
    });
  } catch (error: any) {
    console.error("Error in visit tracking:", error);
    return NextResponse.json({ 
      error: error.message || "Internal server error" 
    }, { status: 500 });
  }
}

