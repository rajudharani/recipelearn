"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { supabase } from "@/lib/supabaseClient";
import { useSession } from "next-auth/react";

interface SavedRecipesContextType {
  savedRecipeIds: string[];
  toggleSaveRecipe: (recipeId: string) => void;
}

const SavedRecipesContext = createContext<
  SavedRecipesContextType | undefined
>(undefined);

export function SavedRecipesProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const [savedRecipeIds, setSavedRecipeIds] = useState<string[]>([]);

  // Load saved recipes from Supabase
  useEffect(() => {
    if (!session) return; // wait for NextAuth to load
    if (!userId) {
      setSavedRecipeIds([]); // user logged out → clear saved list
      return;
    }

    const loadSavedRecipes = async () => {
      const { data, error } = await supabase
        .from("saved_recipes")
        .select("recipe_id")
        .eq("user_id", userId);

      if (!error && data) {
        setSavedRecipeIds(data.map((item) => String(item.recipe_id)));
      }
    };

    loadSavedRecipes();
  }, [session, userId]);

  // Toggle save/unsave recipe
  const toggleSaveRecipe = async (recipeId: string) => {
    if (!userId) return; // 🔥 removed popup, just ignore click

    const isSaved = savedRecipeIds.includes(String(recipeId));

    if (isSaved) {
      // DELETE from supabase
      await supabase
        .from("saved_recipes")
        .delete()
        .eq("user_id", userId)
        .eq("recipe_id", recipeId);

      setSavedRecipeIds((prev) =>
        prev.filter((id) => id !== recipeId)
      );
    } else {
      // INSERT into supabase
      await supabase.from("saved_recipes").insert({
        user_id: userId,
        recipe_id: recipeId,
      });

      setSavedRecipeIds((prev) => [...prev, recipeId]);
    }
  };

  return (
    <SavedRecipesContext.Provider
      value={{ savedRecipeIds, toggleSaveRecipe }}
    >
      {children}
    </SavedRecipesContext.Provider>
  );
}

export function useSavedRecipes() {
  const context = useContext(SavedRecipesContext);
  if (!context) {
    throw new Error(
      "useSavedRecipes must be used within a SavedRecipesProvider"
    );
  }
  return context;
}
