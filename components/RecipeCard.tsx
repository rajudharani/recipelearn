"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSavedRecipes } from "@/context/SavedRecipesContext";
import { Users } from "lucide-react";

// Define Recipe type
export interface Recipe {
  id: string;
  title: string;
  description: string;
  image?: string;
  type?: "veg" | "non-veg";
  calories?: number;
}

interface RecipeCardProps {
  recipe: Recipe;
}

export default function RecipeCard({ recipe }: RecipeCardProps) {
  const { savedRecipeIds, toggleSaveRecipe } = useSavedRecipes();
  const saved = savedRecipeIds.includes(String(recipe.id));
  const router = useRouter();

  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="block transform transition-all duration-300 hover:scale-105 bg-white rounded-2xl shadow-md overflow-hidden"
    >
      {/* Image */}
      {recipe.image && (
        <div className="relative w-full h-48">
          <Image
            src={recipe.image}
            alt={recipe.description}
            fill
            className="object-cover"
          />

          {/* Veg / Non-Veg Badge */}
          {recipe.type && (
            <div className="absolute top-2 left-2 w-6 h-6 z-20">
              <Image
                src={recipe.type === "veg" ? "/veg.jpg" : "/non-veg.jpg"}
                alt={recipe.type === "veg" ? "Veg" : "Non-Veg"}
                width={24}
                height={24}
              />
            </div>
          )}
        </div>
      )}

      {/* Recipe Info */}
      <div className="p-4 flex flex-col flex-1 gap-3">
        {/* Title + Calories */}
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xl font-bold">{recipe.title}</h3>
          {recipe.calories != null && (
            <span className="text-xs bg-red-500/10 text-red-600 px-2 py-1 rounded-full whitespace-nowrap">
              🔥 {recipe.calories} kcal
            </span>
          )}
        </div>

        {/* Description */}
        <p className="text-gray-700 text-sm mb-2">{recipe.description}</p>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            router.push(`/recipes/${recipe.id}?collaborate=1`);
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-yellow-600 hover:text-yellow-500"
        >
          <Users className="w-4 h-4" />
          Collaborative cook
        </button>

        <div className="flex items-center justify-between text-sm">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSaveRecipe(String(recipe.id));
            }}
            className="p-1 transition-transform hover:scale-110"
            aria-label={saved ? "Unsave recipe" : "Save recipe"}
          >
            {saved ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-6 h-6 text-black"
              >
                <path d="M6 2a2 2 0 0 0-2 2v18l8-5 8 5V4a2 2 0 0 0-2-2H6z" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                className="w-6 h-6 text-black"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 3a2 2 0 0 0-2 2v18l9-5 9 5V5a2 2 0 0 0-2-2H5z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
