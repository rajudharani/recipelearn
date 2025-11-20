"use client";

import Image from "next/image";
import Link from "next/link";

interface Recipe {
  id: number;
  title: string;
  description: string;
  image: string;
}

export default function RecipesList({ recipes }: { recipes: Recipe[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {recipes.map((recipe) => (
        <Link
          key={recipe.id}
          href={`/recipes/${recipe.id}`} // ✅ use numeric ID
          className="transform transition-all duration-300 hover:scale-105 relative"
        >
          <div className="bg-white rounded-2xl shadow-md overflow-hidden flex flex-col h-full">
            {recipe.image && (
              <div className="relative w-full h-48">
                <Image
                  src={recipe.image}
                  alt={recipe.title}
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-4 flex flex-col flex-1">
              <h3 className="text-xl font-bold mb-2 line-clamp-2">
                {recipe.title}
              </h3>
              <p className="text-gray-700 text-sm line-clamp-3">
                {recipe.description}
              </p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
