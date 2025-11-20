"use client";

import { useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useSavedRecipes } from "@/context/SavedRecipesContext";
import recipes from "@/data/recipes";
import RecipeCard from "@/components/RecipeCard";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const { savedRecipeIds } = useSavedRecipes();

  const favoriteRecipes = useMemo(() => {
    if (!savedRecipeIds?.length) return [];
    return savedRecipeIds
      .map((id) => recipes.find((recipe) => recipe.id === id))
      .filter(Boolean);
  }, [savedRecipeIds]);

  if (status === "loading") {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center text-gray-500">
        Loading your profile...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center text-gray-500">
        Please log in to view your profile.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-gray-500">
            Welcome back
          </p>
          <h1 className="text-3xl font-bold text-gray-900">
            {session.user.name || session.user.email}
          </h1>
        </div>

        <div className="rounded-2xl bg-white shadow border border-gray-100 p-6 flex flex-wrap gap-8">
          <div>
            <p className="text-sm text-gray-500">Saved recipes</p>
            <p className="text-2xl font-semibold text-gray-900">
              {favoriteRecipes.length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Account status</p>
            <p className="text-base font-semibold text-green-600">Active</p>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold text-gray-900">
            Saved Recipes
          </h2>
          <p className="text-sm text-gray-500">
            {favoriteRecipes.length
              ? "Here are the recipes you saved for quick access."
              : "Save a recipe to see it listed here."}
          </p>
        </div>

        {favoriteRecipes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteRecipes.map((recipe) => (
              <RecipeCard key={recipe!.id} recipe={recipe!} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-500">
            You have no saved recipes yet. Browse our recipes and tap the
            bookmark icon to save your favorites.
          </div>
        )}
      </div>
    </div>
  );
}