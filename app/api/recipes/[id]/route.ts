import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function GET(req: Request, context: { params: any }) {
  const params = await context.params; 
  const id = params.id;
  if (!id) return NextResponse.json({ error: "Recipe ID is required" }, { status: 400 });

  const { data, error } = await supabase.from("recipes").select("*").eq("id", id).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ recipe: data });
}

export async function PUT(req: Request, context: { params: any }) {
  const params = await context.params;
  const id = params.id;
  if (!id) return NextResponse.json({ error: "Recipe ID is required" }, { status: 400 });

  const body = await req.json();
  const { data, error } = await supabase.from("recipes").update(body).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ recipe: data });
}

export async function DELETE(req: Request, context: { params: any }) {
  const params = await context.params;
  const id = params.id;
  if (!id) return NextResponse.json({ error: "Recipe ID is required" }, { status: 400 });

  const { data, error } = await supabase.from("recipes").delete().eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ message: "Deleted", recipe: data });
}
