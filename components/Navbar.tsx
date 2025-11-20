"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, ChevronDown } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import UserDropdown from "../components/UserDropdown";
import { useSavedRecipes } from "@/context/SavedRecipesContext"; // ✅ import context

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [recipesDropdownOpen, setRecipesDropdownOpen] = useState(false);
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { data: session } = useSession();
  const { savedRecipeIds } = useSavedRecipes(); // ✅ get saved recipes

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setRecipesDropdownOpen(false);
        setAdminDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <nav className="fixed top-0 left-0 w-full bg-black/80 text-white backdrop-blur-md z-50 border-b border-white/10">
      <div className="max-w-9xl mx-auto flex justify-between items-center px-8 py-4">
        {/* Logo */}
        <Link href="/" className="text-xl font-bold tracking-tight text-yellow-400">
          🍳 RecipeLearn
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex gap-12 text-lg items-center">
          <Link
            href="/"
            className={`hover:text-yellow-400 transition ${pathname === "/" ? "text-yellow-400" : ""}`}
          >
            Home
          </Link>

          {/* Recipes Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setRecipesDropdownOpen(!recipesDropdownOpen)}
              className={`hover:text-yellow-400 transition flex items-center gap-1 text-base ${
                pathname.startsWith("/recipes") ? "text-yellow-400" : ""
              }`}
            >
              Recipes
              <ChevronDown
                size={16}
                className={`transition-transform ${recipesDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>
            {recipesDropdownOpen && (
              <div className="absolute top-full left-0 mt-3 bg-black/90 backdrop-blur-lg rounded-xl shadow-2xl py-3 min-w-[220px] text-base">
                <Link
                  href="/recipes/churros"
                  onClick={() => setRecipesDropdownOpen(false)}
                  className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition"
                >
                  Churros
                </Link>
                <Link
                  href="/recipes/pasta"
                  onClick={() => setRecipesDropdownOpen(false)}
                  className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition"
                >
                  Creamy Garlic Pasta
                </Link>
                <Link
                  href="/recipes/chocolate-cake"
                  onClick={() => setRecipesDropdownOpen(false)}
                  className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition"
                >
                  Chocolate Cake
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/about"
            className={`hover:text-yellow-400 transition ${pathname === "/about" ? "text-yellow-400" : ""}`}
          >
            About Us
          </Link>

          <Link href="/cookbook">Cookbook</Link>

          {session?.user && (
            <Link
              href="/challenge"
              className={`hover:text-yellow-400 transition ${pathname === "/challenge" ? "text-yellow-400" : ""}`}
            >
              🧩Challenge
            </Link>
          )}

          <a href="#footer" className="hover:text-yellow-400 transition">
            Footer
          </a>

          {/* Admin Dropdown */}
          {(session?.user &&
            (session.user.role === "admin" ||
              (process.env.NEXT_PUBLIC_ADMIN_EMAIL &&
                (session.user.email || "").toLowerCase() ===
                  process.env.NEXT_PUBLIC_ADMIN_EMAIL.toLowerCase()))) && (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                className={`hover:text-yellow-400 transition flex items-center gap-1 ${
                  pathname.startsWith("/admin") ? "text-yellow-400" : ""
                }`}
              >
                Admin
                <ChevronDown
                  size={16}
                  className={`transition-transform ${adminDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>
              {adminDropdownOpen && (
                <div className="absolute top-full left-0 mt-3 bg-black/90 backdrop-blur-lg rounded-xl shadow-2xl py-3 min-w-[220px] text-base">
                  <Link href="/admin/dashboard" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Dashboard</Link>
                  <Link href="/admin/visits" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Manage Visited</Link>
                  <Link href="/admin/users" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Manage Users</Link>
                  <Link href="/admin/recipes" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Manage Recipes</Link>
                  <Link href="/admin/courses" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Manage Courses</Link>
                  <Link href="/admin/course-requests" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Course Requests</Link>
                  <Link href="/admin/reviews" className="block px-4 py-2 hover:bg-gray-800 hover:text-yellow-400 transition">Reviews</Link>
                </div>
              )}
            </div>
          )}

          {/* ✅ User / Login Section + Saved Recipes Icon */}
          {session?.user ? (
            <div className="flex items-center gap-5">
              {/* Profile avatar */}
              {session.user.image ? (
                <img
                  src={session.user.image}
                  alt="avatar"
                  className="w-9 h-9 rounded-full border-2 border-yellow-400 object-cover"
                  onError={(e) => {
                    e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      session.user?.name || session.user?.email || "User"
                    )}&background=fbbf24&color=000&size=128`;
                  }}
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-yellow-400 flex items-center justify-center text-black font-semibold text-sm">
                  {(session.user.name || session.user.email || "U")
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}

              {/* Dropdown for username → My Favorites */}
              <UserDropdown user={session.user} />

              {/* Sign Out button */}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="px-4 py-2 rounded-full bg-yellow-400 text-black text-base hover:bg-yellow-300 transition"
              >
                Sign out
              </button>

              {/* Saved Recipes Icon */}
              <Link href="/saved-recipes" className="relative ml-1">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="w-6 h-6 text-yellow-400 hover:text-yellow-300 transition"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 5v14l7-7 7 7V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"
                  />
                </svg>
                {savedRecipeIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
                    {savedRecipeIds.length}
                  </span>
                )}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="opacity-90 hover:opacity-100">
                Login
              </Link>
              <Link href="/register" className="opacity-90 hover:opacity-100">
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden focus:outline-none p-2">
          {menuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>
    </nav>
  );
}
