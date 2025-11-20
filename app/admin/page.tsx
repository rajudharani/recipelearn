"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Recipe { id: string; title: string; description?: string; image?: string; }

export default function ManageRecipesPage() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { fetchRecipes(); }, []);

  const fetchRecipes = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/recipes");
      let data = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) { setError((data as any)?.error || "Failed"); return; }
      setRecipes((data as any).recipes || []);
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete?")) return;
    try {
      const res = await fetch(`/api/recipes/${id}`, { method: "DELETE" });
      let data = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) { alert((data as any)?.error || "Failed"); return; }
      setRecipes(prev => prev.filter(r => r.id !== id));
    } catch (err) { console.error(err); }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="p-6">
      <button onClick={() => router.push("/admin/recipes/add")} className="bg-yellow-400 px-4 py-2 rounded">Add Recipe</button>
      <table className="mt-4 w-full border">
        <thead>
          <tr><th>Title</th><th>Description</th><th>Image</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {recipes.map(r => (
            <tr key={r.id} className="border-t">
              <td>{r.title}</td>
              <td>{r.description || "—"}</td>
              <td>{r.image ? <img src={r.image} className="h-12 w-12 object-cover"/> : "—"}</td>
              <td>
                <button onClick={() => router.push(`/admin/recipes/edit/${r.id}`)} className="bg-blue-400 px-2 py-1 rounded text-white">Edit</button>
                <button onClick={() => handleDelete(r.id)} className="bg-red-400 px-2 py-1 rounded text-white ml-2">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
