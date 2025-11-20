"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

interface Review {
  id: string;
  recipe_id: string;
  name: string | null;
  rating: number | null;
  comment: string | null;
  created_at: string;
  recipes?: {
    title: string;
  };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      const { data, error } = await supabase
        .from("recipe_reviews")
        .select(`
          id,
          recipe_id,
          name,
          rating,
          comment,
          created_at,
          recipes (title)
        `)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setReviews(data);
      }

      setLoading(false);
    };

    fetchReviews();
  }, []);

  if (loading) return <div className="p-6">Loading reviews...</div>;

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">Recipe Reviews</h1>

      <div className="grid gap-4">
        {reviews.map((rev) => (
          <div key={rev.id} className="border rounded-lg p-4 bg-white shadow-sm">
            <div className="flex justify-between">
              <h2 className="text-xl font-semibold">
                {rev.recipes?.title || "Unknown Recipe"}
              </h2>
              <span className="text-yellow-500 text-lg">
                {rev.rating ? "★".repeat(rev.rating) : "No rating"}
              </span>
            </div>

            <p className="text-gray-600 mt-1">
              <b>User:</b> {rev.name || "Anonymous"}
            </p>

            {rev.comment && (
              <p className="mt-2 text-gray-800">
                <b>Comment:</b> {rev.comment}
              </p>
            )}

            <p className="text-gray-400 text-sm mt-2">
              {new Date(rev.created_at).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
