"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Recipe { id: string; title: string; description?: string; image?: string; }

export default function ManageRecipesPage() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null); 

  useEffect(() => { fetchRecipes(); }, []);

  const fetchRecipes = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/recipes");
      const data = await res.json();
      setRecipes(data.recipes || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this recipe?")) return;
    setActionLoading(id);
    try {
      const res = await fetch(`/api/recipes/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to delete");
      setRecipes(prev => prev.filter(r => r.id !== id));
      setMessage({ type: "success", text: "Recipe deleted successfully!" });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Failed to delete" });
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[300px]">
      <div className="animate-spin h-10 w-10 border-b-2 border-yellow-400 rounded-full"></div>
    </div>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-4">Manage Recipes</h1>

      {/* Messages */}
      {message && (
        <div
          className={`mb-4 p-3 rounded ${
            message.type === "success" ? "bg-green-50 border-green-200 text-green-700" :
            "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <button
        onClick={() => router.push("/admin/recipes/add")}
        className="bg-yellow-400 px-4 py-2 rounded mb-4 hover:bg-yellow-500 text-white"
      >
        + Add Recipe
      </button>

      <table className="w-full border rounded overflow-hidden">
        <thead className="bg-gray-50 border-b">
          <tr>
            <th className="p-3 text-left">Title</th>
            <th className="p-3 text-left">Description</th>
            <th className="p-3 text-left">Image</th>
            <th className="p-3 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {recipes.length === 0 && (
            <tr>
              <td colSpan={4} className="text-center p-6 text-gray-500">No recipes found</td>
            </tr>
          )}
          {recipes.map(r => (
            <tr key={r.id} className="border-b hover:bg-gray-50 transition">
              <td className="p-3">{r.title}</td>
              <td className="p-3">{r.description || "—"}</td>
              <td className="p-3">{r.image ? <img src={r.image} className="h-16 w-16 object-cover rounded"/> : "—"}</td>
              <td className="p-3 space-x-2">
                <button
                  onClick={() => router.push(`/admin/recipes/edit/${r.id}`)}
                  className="bg-blue-400 text-white px-2 py-1 rounded hover:bg-blue-500"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(r.id)}
                  className={`bg-red-400 text-white px-2 py-1 rounded hover:bg-red-500 ${actionLoading === r.id ? "opacity-60 cursor-not-allowed" : ""}`}
                  disabled={actionLoading === r.id}
                >
                  {actionLoading === r.id ? "Deleting..." : "Delete"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 text-sm text-gray-600">
        Total Recipes: {recipes.length}
      </div>
    </div>
  );
}
