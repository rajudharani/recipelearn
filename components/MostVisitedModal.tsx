"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabaseClient";
import { useSession } from "next-auth/react";

interface Recipe {
  id: string;
  title: string;
  image?: string;
  visit_count?: number;
}

export default function MostVisitedModal() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const [open, setOpen] = useState(false);
  const [recipe, setRecipe] = useState<Recipe | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    let cancelled = false;
    const load = async () => {
      try {
        if (isAdmin) {
          // Only admins are allowed to hit the restricted analytics endpoint
          const res = await fetch("/api/admin/visits/summary?range=30d", {
            credentials: "include",
          }).catch(() => null);
          if (res && res.ok) {
            const data = await res.json().catch(() => ({}));
            const r = (data.recipes || [])[0];
            if (!cancelled && r) {
              setRecipe(r);
              setOpen(true);
              return;
            }
          }
        }
      } catch {}
      // Fallback: use public Supabase to read top recipe by visit_count
      try {
        const { data } = await supabase
          .from("recipes")
          .select("id,title,image,visit_count")
          .order("visit_count", { ascending: false, nullsFirst: false })
          .limit(1);
        if (!cancelled && data && data.length && (data[0].visit_count || 0) > 0) {
          setRecipe(data[0] as Recipe);
          setOpen(true);
        }
      } catch {}
    };
    load();
    return () => { cancelled = true; };
  }, [isAdmin, status]);

  if (!open || !recipe) return null;

  return (
    <div className="fixed z-[60] right-4 bottom-6 sm:right-6 sm:bottom-8">
      <div
        className="relative w-[90vw] max-w-sm sm:max-w-md bg-white/95 backdrop-blur rounded-2xl shadow-2xl border border-yellow-200
        transition-all duration-300 ease-out animate-[slide-in-up_300ms_ease-out] overflow-hidden"
      >
        <div className="absolute -right-10 -top-10 w-28 h-28 bg-yellow-200 rounded-full blur-2xl opacity-40 pointer-events-none" />
        <div className="absolute -left-8 -bottom-8 w-24 h-24 bg-yellow-100 rounded-full blur-xl opacity-40 pointer-events-none" />

        <button
          className="absolute right-3 top-3 text-gray-500 hover:text-gray-800 rounded-full w-8 h-8 flex items-center justify-center hover:bg-gray-100"
          onClick={() => setOpen(false)}
          aria-label="Close"
        >
          ✕
        </button>

        <div className="px-5 pt-5 pb-4 flex items-center gap-3">
          <span className="text-xl">⭐</span>
          <div>
            <p className="text-xs uppercase tracking-wide text-yellow-700 font-semibold">Trending</p>
            <h3 className="text-lg font-bold text-gray-900">Most Visited Recipe</h3>
          </div>
        </div>

        <div className="px-5 pb-5">
          <div className="flex gap-4">
            {recipe.image && (
              <Image
                src={recipe.image}
                alt={recipe.title}
                width={96}
                height={96}
                className="w-24 h-24 rounded-lg object-cover flex-shrink-0 ring-2 ring-yellow-300"
              />
            )}
            <div className="flex-1 min-w-0">
              <h4 className="text-base font-semibold truncate">{recipe.title}</h4>
              {typeof recipe.visit_count === "number" && (
                <p className="text-xs text-gray-600 mt-1">
                  {recipe.visit_count} visits in the last month
                </p>
              )}
              <div className="mt-3 flex items-center gap-2">
                <Link
                  href={`/recipes/${recipe.id}`}
                  className="inline-flex px-3 py-2 rounded-lg bg-yellow-400 text-black font-semibold hover:bg-yellow-300 transition-colors"
                  onClick={() => setOpen(false)}
                >
                  View Recipe
                </Link>
                <Link
                  href="/recipes"
                  className="text-sm text-gray-700 hover:text-gray-900 underline underline-offset-2"
                  onClick={() => setOpen(false)}
                >
                  Browse all
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


