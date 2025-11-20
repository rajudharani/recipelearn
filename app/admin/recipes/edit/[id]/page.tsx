"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function EditRecipePage() {
  const params = useParams();
  const id = params.id;
  const router = useRouter();

  const [recipe, setRecipe] = useState({ title: "", description: "", image: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Fetch the recipe by ID
  useEffect(() => {
    if (!id) return;

    setLoading(true);
    fetch(`/api/recipes/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.recipe) setRecipe(data.recipe);
        else setMessage({ type: "error", text: data.error || "Recipe not found" });
      })
      .catch(err => setMessage({ type: "error", text: "Failed to fetch recipe" }))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return alert("Recipe ID missing");

    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/recipes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipe),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data?.error || "Failed to update");

      setMessage({ type: "success", text: "Recipe updated successfully!" });
      
      setTimeout(() => router.push("/admin/recipes"), 1000);
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Update failed" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[200px]">
      <div className="animate-spin h-10 w-10 border-b-2 border-yellow-400 rounded-full"></div>
    </div>
  );

  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">Edit Recipe</h1>

      {/* Success/Error messages */}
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          value={recipe.title}
          onChange={e => setRecipe({ ...recipe, title: e.target.value })}
          placeholder="Title"
          className="w-full border px-3 py-2 rounded"
          required
        />

        <textarea
          value={recipe.description}
          onChange={e => setRecipe({ ...recipe, description: e.target.value })}
          placeholder="Description"
          className="w-full border px-3 py-2 rounded"
        />

        <input
          type="text"
          value={recipe.image}
          onChange={e => setRecipe({ ...recipe, image: e.target.value })}
          placeholder="Image URL"
          className="w-full border px-3 py-2 rounded"
        />

        <button
          type="submit"
          disabled={submitting}
          className={`bg-yellow-400 px-4 py-2 rounded text-white hover:bg-yellow-500 ${submitting ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          {submitting ? "Updating..." : "Update Recipe"}
        </button>
      </form>
    </div>
  );
}
