"use client";

import React,{ useEffect, useState, Fragment } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabaseClient";
import ChatWidget from "@/components/ChatWidget";
import { useSavedRecipes } from "@/context/SavedRecipesContext";
import { Search, X, ArrowUp, ArrowDown } from "lucide-react";
import { Menu, Transition } from "@headlessui/react";



interface Recipe {
  id: string;
  title: string;
  description: string;
  image?: string;
  type?: "veg" | "non-veg";
  youtubeId?: string;
  calories?: number;
}

// Custom dropdown component
const CustomDropdown = ({
  label,
  options,
  value,
  setValue,
  renderIcon,
}: {
  label: string;
  options: string[];
  value: string;
  setValue: (val: string) => void;
  renderIcon?: (option: string) => React.ReactNode;
}) => {
  return (
    <Menu as="div" className="relative w-full md:w-1/3">
      <Menu.Button className="w-full bg-gray-100 pl-4 pr-4 py-3 rounded-xl border border-gray-300 focus:border-black outline-none flex justify-between items-center text-gray-700 transition">
        <span className="flex items-center gap-2">
          {value === "all" || value === "none"
            ? label
            : renderIcon?.(value)}
          {value !== "all" && value !== "none" ? value.charAt(0).toUpperCase() + value.slice(1) : ""}
        </span>
        <span className="text-gray-500">▼</span>
      </Menu.Button>

      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg z-50">
          {options.map((option) => (
            <Menu.Item key={option}>
              {({ active }: { active: boolean }) => (
                <button
                  onClick={() => setValue(option)}
                  className={`w-full px-4 py-2 text-left flex items-center gap-2 transition-colors ${
                    active ? "bg-gray-100" : ""
                  }`}
                >
                  {renderIcon?.(option)}
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </button>
              )}
            </Menu.Item>
          ))}
        </Menu.Items>
      </Transition>
    </Menu>
  );
};

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortOrder, setSortOrder] = useState("none");

  const { savedRecipeIds, toggleSaveRecipe } = useSavedRecipes();

  useEffect(() => {
    const fetchRecipes = async () => {
      const { data, error } = await supabase.from("recipes").select("*");
      if (error) {
        console.error("Error fetching recipes:", error);
        setRecipes([]);
      } else {
        setRecipes(data || []);
      }
      setLoading(false);
    };
    fetchRecipes();
  }, []);

  if (loading) return <div>Loading recipes...</div>;

  const filteredRecipes = recipes
    .filter((recipe) =>
      recipe.title.toLowerCase().includes(search.toLowerCase())
    )
    .filter((recipe) =>
      filterType === "all" ? true : recipe.type === filterType
    )
    .sort((a, b) => {
      if (sortOrder === "asc") return (a.calories || 0) - (b.calories || 0);
      if (sortOrder === "desc") return (b.calories || 0) - (a.calories || 0);
      return 0;
    });

  return (
    <div className="max-w-6xl mx-auto px-6 pt-4 pb-10">
      <h1 className="text-3xl font-bold mb-3">All Recipes 🍳</h1>

      {/* FILTER BAR */}
      <div className="w-full bg-white rounded-2xl p-5 shadow-sm border border-gray-200 flex flex-col gap-4  mb-8">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-500 w-5 h-5" />
          <input
                type="text"
                placeholder="Search recipes..."
                 value={search}
                  onChange={(e) => {
                       // Allow only letters and spaces
                  const value = e.target.value;
                 if (/^[a-zA-Z\s]*$/.test(value)) {
                   setSearch(value);
                  }
              }}
            className="w-full bg-gray-100 pl-10 pr-4 py-3 rounded-xl outline-none text-gray-700 border border-gray-300 focus:border-black transition"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Type Dropdown */}
          <CustomDropdown
            label="Type"
            options={["all", "veg", "non-veg"]}
            value={filterType}
            setValue={setFilterType}
            renderIcon={(option) => {
              if (option === "veg")
                return <span className="w-3 h-3 rounded-full bg-green-500 inline-block" />;
              if (option === "non-veg")
                return <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />;
              return <span className="w-3 h-3 rounded-full bg-gray-300 inline-block" />;
            }}
          />

          {/* Calories Dropdown */}
          <CustomDropdown
            label="Sort by Calories"
            options={["none", "asc", "desc"]}
            value={sortOrder}
            setValue={setSortOrder}
            renderIcon={(option) => {
              if (option === "asc") return <ArrowUp className="w-4 h-4 text-gray-700" />;
              if (option === "desc") return <ArrowDown className="w-4 h-4 text-gray-700" />;
              return <span className="w-3 h-3 rounded-full bg-gray-300 inline-block" />;
            }}
          />

          {/* Clear */}
          <button
            onClick={() => {
              setSearch("");
              setFilterType("all");
              setSortOrder("none");
            }}
            className="w-full md:w-auto flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-xl hover:bg-gray-800 transition"
          >
            <X className="w-4 h-4" />
            Clear Filters
          </button>
        </div>
      </div>

      {/* RECIPE GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredRecipes.map((recipe) => {
          const isSaved = savedRecipeIds.includes(recipe.id);

          return (
            <div key={recipe.id} className="relative">
              <Link
                href={`/recipes/${recipe.id}`}
                className="bg-white rounded-2xl shadow overflow-hidden flex flex-col h-full  transition-transform hover:scale-105 relative"
              >
                {/* Image */}
                {recipe.image ? (
                  <div className="relative w-full h-48">
                    <Image
                      src={recipe.image}
                      alt={recipe.title}
                      fill
                      className="object-cover"
                    />
                    {recipe.type && (
                      <div className="absolute top-2 left-2 w-6 h-6">
                        <Image
                          src={recipe.type === "veg" ? "/veg.jpg" : "/non-veg.jpg"}
                          alt={recipe.type}
                          width={24}
                          height={24}
                        />
                      </div>
                    )}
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

                {/* Details */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold">{recipe.title}</h3>
                    {recipe.calories && (
                      <span className="text-xs bg-red-500/10 text-red-600 px-2 py-1 rounded-full whitespace-nowrap">
                        🔥 {recipe.calories} kcal
                      </span>
                    )}
                  </div>

                  <p className="text-gray-700 text-sm mb-2">{recipe.description}</p>

                  <div className="flex justify-end -mt-6">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleSaveRecipe(recipe.id);
                      }}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      {isSaved ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="w-6 h-6 text-red-500"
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

              <ChatWidget />
            </div>
          );
        })}
      </div>
    </div>
  );
}