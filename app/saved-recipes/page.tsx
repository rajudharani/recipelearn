"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabaseClient";
import recipesData from "@/data/recipes";
import { useSavedRecipes } from "@/context/SavedRecipesContext";

interface Recipe {
  id: string;
  title: string;
  description: string;
  image?: string;
  youtubeId?: string;
  calories?: number;
}

export default function SavedRecipesPage() {
  const { savedRecipeIds, toggleSaveRecipe } = useSavedRecipes();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSavedRecipes = async () => {
      if (!savedRecipeIds || savedRecipeIds.length === 0) {
        setRecipes([]);
        setLoading(false);
        return;
      }

      try {
        console.log("Fetching recipes with IDs:", savedRecipeIds);

        // If your recipe IDs are NUMBER, uncomment ↓ this
        // const numericIds = savedRecipeIds.map((id) => Number(id));

        const { data, error } = await supabase
          .from("recipes")
          .select("*")
          .in("id", savedRecipeIds); // 🔥 FIXED

        if (error) {
          console.error("Error loading saved recipes:", error);
          const fallback = savedRecipeIds
            .map((id) => recipesData.find((r) => r.id === id))
            .filter(Boolean) as Recipe[];
          setRecipes(fallback);
        } else {
          setRecipes(data || []);
        }
      } catch (err) {
        console.error("Unexpected error loading saved recipes:", err);
        setRecipes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSavedRecipes();
  }, [savedRecipeIds]);

  if (loading) return <div className="text-center mt-20">Loading saved recipes...</div>;

  if (recipes.length === 0)
    return <div className="text-center mt-20 text-gray-500">No saved recipes yet!</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-6">Saved Recipes ⭐</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {recipes.map((recipe) => (
          <Link
            key={recipe.id}
            href={`/recipes/${recipe.id}`}
            className="bg-white rounded-2xl shadow overflow-hidden flex flex-col h-full block transition-transform hover:scale-105 relative"
          >
            {recipe.image ? (
              <div className="relative w-full h-48">
                <Image
                  src={recipe.image}
                  alt={recipe.title}
                  fill
                  className="object-cover"
                />
              </div>
            ) : recipe.youtubeId ? (
              <div className="relative w-full h-48 bg-gray-200 flex items-center justify-center">
                <img
                  src={`https://img.youtube.com/vi/${recipe.youtubeId}/0.jpg`}
                  alt={recipe.title}
                  className="object-cover w-full h-full"
                />
              </div>
            ) : null}

            <div className="p-4 flex flex-col flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xl font-bold">{recipe.title}</h3>
                {recipe.calories && (
                  <span className="text-xs bg-red-500/10 text-red-600 px-2 py-1 rounded-full whitespace-nowrap">
                    🔥 {recipe.calories} kcal
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between mt-2">
                <p className="text-gray-700 text-sm flex-1 pr-2">{recipe.description}</p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleSaveRecipe(recipe.id);
                    }}
                    className="p-1 transition-transform hover:scale-110"
                    aria-label="Unsave recipe"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-6 h-6 text-red-500"
                    >
                      <path d="M6 2a2 2 0 0 0-2 2v18l8-5 8 5V4a2 2 0 0 0-2-2H6z" />
                    </svg>
                  </button>
                </div>
              </div>

            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
