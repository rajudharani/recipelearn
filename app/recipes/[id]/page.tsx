"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Image from "next/image";
import ProtectedRoute from "@/components/ProtectedRoute";
import CollaborativeModal from "@/components/collab/CollaborativeModal";

interface Step {
  title: string;
  desc: string;
  img?: string;
}

interface Recipe {
  id: string;
  title: string;
  description: string;
  image: string;
  steps?: Step[];
  youtubeId?: string;
}

export default function SingleRecipePageWrapper() {
  return (
    <ProtectedRoute>
      <SingleRecipePageContent />
    </ProtectedRoute>
  );
}

function SingleRecipePageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recipeId = params.id as string;

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [showPopup, setShowPopup] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const navBlockedRef = useRef(false);

  const [name, setName] = useState<string>("");
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);

  useEffect(() => {
    if (!recipeId) return;
    let cancelled = false;

    const fetchRecipe = async () => {
      try {
        const { data, error } = await supabase
          .from("recipes")
          .select("*")
          .eq("id", recipeId)
          .single();

        if (error || !data) {
          console.error("fetchRecipe error:", error);
          if (!cancelled) setErrorMsg("Recipe not found or cannot be fetched.");
        } else {
          if (!cancelled) setRecipe(data as Recipe);
        }
      } catch (err) {
        console.error("fetchRecipe exception:", err);
        if (!cancelled) setErrorMsg("Failed fetching recipe.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchRecipe();

    return () => {
      cancelled = true;
    };
  }, [recipeId]);

  useEffect(() => {
    if (!recipeId) return;

    const getHrefFromElement = (el: Element | null) => {
      if (!el) return null;
      const a = el.closest("a");
      if (!a) return null;
      const href = (a as HTMLAnchorElement).getAttribute("href");
      if (!href) return null;
      if (
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      )
        return null;
      return href;
    };

    const interceptNav = (href: string | null) => {
      if (!href) return;

      if (navBlockedRef.current) return;
      navBlockedRef.current = true;
      setPendingHref(href);
      setShowPopup(true);
    };

    const handleClickCapture = (e: MouseEvent) => {
      try {
        const target = e.target as Element | null;
        const href = getHrefFromElement(target);
        if (!href) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();
        interceptNav(href);
      } catch (err) {}
    };

    const handleDown = (e: Event) => {
      try {
        const target = e.target as Element | null;
        const href = getHrefFromElement(target);
        if (!href) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        interceptNav(href);
      } catch (err) {}
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      const active = document.activeElement;
      const href = getHrefFromElement(active);
      if (!href) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      interceptNav(href);
    };

    const handlePopState = (e: PopStateEvent) => {
      e.preventDefault();
      const current = window.location.href;
      window.history.pushState(null, "", current);
      if (!navBlockedRef.current) {
        navBlockedRef.current = true;
        setPendingHref("BACK");
        setShowPopup(true);
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      if (!navBlockedRef.current) {
        navBlockedRef.current = true;
        setPendingHref("RELOAD");
        setShowPopup(true);
      }
    };

    const observer = new MutationObserver(() => {});
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("click", handleClickCapture, true);
    document.addEventListener("mousedown", handleDown, true);
    document.addEventListener("touchstart", handleDown, { passive: false, capture: true });
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("click", handleClickCapture, true);
      document.removeEventListener("mousedown", handleDown, true);
      document.removeEventListener("touchstart", handleDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      observer.disconnect();
      navBlockedRef.current = false;
    };
  }, [recipeId]);

  const submitReview = async () => {
    if (!recipeId) return;

    if (!name.trim() && !rating && comment.trim().length === 0) {
      alert("Please enter your name, a rating, or a comment before submitting (or press Skip).");
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        recipe_id: recipeId,
        name: name?.trim() || "Anonymous",
        rating: rating || null,
        comment: comment?.trim() || null,
      };

      const { data, error } = await supabase.from("recipe_reviews").insert([payload]);

      if (error) {
        alert("Could not save review.");
      }
    } catch (err) {
      alert("Failed to save review.");
    } finally {
      setSaving(false);
      setShowPopup(false);

      if (pendingHref === "BACK") {
        window.history.back();
      } else if (pendingHref === "RELOAD") {
        window.location.reload();
      } else if (pendingHref) {
        window.location.href = pendingHref;
      } else {
        window.location.href = "/";
      }

      setPendingHref(null);
      navBlockedRef.current = false;
    }
  };

  const skipReview = () => {
    setShowPopup(false);

    if (pendingHref === "BACK") {
      window.history.back();
    } else if (pendingHref === "RELOAD") {
      window.location.reload();
    } else if (pendingHref) {
      window.location.href = pendingHref;
    } else {
      window.location.href = "/";
    }

    setPendingHref(null);
    navBlockedRef.current = false;
  };

  const handleSessionCreated = (sessionId: string) => {
    setCollabOpen(false);
    router.push(`/recipes/${recipeId}/collab/${sessionId}`);
  };

  useEffect(() => {
    if (searchParams?.get("collaborate") === "1") {
      setCollabOpen(true);
    }
  }, [searchParams]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen text-xl font-semibold">
        Loading recipe...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="flex items-center justify-center h-screen text-xl font-semibold text-red-500">
        {errorMsg}
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="flex items-center justify-center h-screen text-xl font-semibold text-red-500">
        Recipe not found!
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gray-100">
      <div className="bg-black h-[30vh] w-full"></div>
      <div className="absolute left-1/2 -translate-x-1/2 top-6 bg-white/10 backdrop-blur-lg border border-white/30 shadow-xl rounded-xl p-8 text-center w-[90%] max-w-3xl">
        <h1 className="text-4xl font-bold text-white drop-shadow-lg">{recipe.title}</h1>
        <p className="text-lg text-gray-200 mt-2">{recipe.description}</p>
      </div>

      <div className="flex flex-col md:flex-row items-start justify-between mt-20 px-8 max-w-6xl mx-auto gap-6">
        <div className="flex-1 text-left">
          <h2 className="text-2xl font-semibold mb-4">{recipe.title} Recipe Details</h2>
          <p className="text-gray-700 leading-relaxed mb-12">{recipe.description}</p>

          <div className="mt-12 flex justify-center">
            <div className="bg-white/20 backdrop-blur-lg border border-white/30 shadow-xl rounded-xl p-4 text-center w-[40%] max-w-sm">
              <h3 className="text-1xl font-bold text-yellow-400 mb-2">🎉 Let’s Dive Into the Recipe! 🎉</h3>
              <div className="text-2xl animate-bounce text-yellow-300">⬇️⬇️⬇️</div>
            </div>
          </div>
        </div>

        <div className="w-[300px] flex-shrink-0">
          <Image src={recipe.image} alt={recipe.title} width={300} height={300} className="w-full h-auto rounded-lg shadow-lg" />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 px-8 max-w-6xl mx-auto mt-12">
        <div className="flex-1">
          {recipe.steps?.map((step, idx) => (
            <div key={idx} className="mb-8">
              <h3 className="text-xl font-semibold mb-2">Step {idx + 1}: {step.title}</h3>
              <p className="text-gray-700 leading-relaxed">{step.desc}</p>
              {step.img && (
                <Image src={step.img} alt={step.title} width={400} height={250} className="w-full h-auto rounded-lg shadow-lg mt-2" />
              )}
            </div>
          ))}
        </div>

        {recipe.youtubeId && (
          <div className="w-full md:w-[450px] flex-shrink-0">
            <div className="sticky top-20 bg-white p-4 rounded-lg shadow-xl border-2 border-yellow-400">
              <h3 className="text-xl font-bold text-gray-800 mb-3 text-center">📹 Watch Video Tutorial</h3>
              <iframe
                className="w-full h-[350px] md:h-[400px] rounded-lg shadow-lg"
                src={`https://www.youtube.com/embed/${recipe.youtubeId}`}
                title={`${recipe.title} Video`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
              <div className="flex flex-wrap gap-4 mt-6">
  <button
    onClick={() =>
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${window.location.href}`,
        "_blank"
      )
    }
    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
  >
    Share on Facebook
  </button>

  <button
    onClick={() =>
      window.open(
        `https://twitter.com/intent/tweet?url=${window.location.href}&text=Check out this recipe!`,
        "_blank"
      )
    }
    className="bg-blue-400 text-white px-4 py-2 rounded hover:bg-blue-500"
  >
    Share on Twitter
  </button>

  <button
    onClick={() =>
      window.open(
        `https://wa.me/?text=Check out this recipe: ${window.location.href}`,
        "_blank"
      )
    }
    className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
  >
    Share on WhatsApp
  </button>

  <button
    onClick={() => {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied!");
    }}
    className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
  >
    Copy Link
  </button>

  <button
    onClick={() => window.print()}
    className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600"
  >
    Print Recipe
  </button>
              </div>
              <button
                onClick={() => setCollabOpen(true)}
                className="mt-6 w-full rounded-2xl bg-gradient-to-r from-yellow-400 to-yellow-300 py-3 text-sm font-semibold text-gray-900 hover:from-yellow-300 hover:to-yellow-200 shadow-lg"
              >
                👥 Collaborative Cooking Mode
              </button>

            </div>
          </div>
        )}
      </div>

      {/* POPUP ALWAYS SHOWS */}
      {showPopup && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-xl shadow-xl w-[90%] max-w-md">
            <h2 className="text-xl font-semibold mb-3 text-center">Before you leave…</h2>
            <p className="text-gray-600 mb-4 text-center">Please rate this recipe and leave a quick comment — it helps others.</p>

            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border p-2 rounded mb-3"
            />

            <div className="mb-3 flex justify-center gap-2 text-3xl">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setRating(n)} className={rating >= n ? "text-yellow-500" : "text-gray-300"} aria-label={`Rate ${n}`}>★</button>
              ))}
            </div>

            <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Write your feedback..." className="w-full border p-2 rounded mb-4" />

            <div className="flex justify-end gap-3">
              <button onClick={skipReview} className="px-4 py-2 bg-gray-300 rounded" disabled={saving}>Skip</button>

              <button onClick={submitReview} className="px-4 py-2 bg-orange-500 text-white rounded" disabled={saving}>
                {saving ? "Saving..." : "Submit & Continue"}
              </button>
            </div>
          </div>
        </div>
      )}

      {collabOpen && recipe && (
        <CollaborativeModal
          recipeId={recipe.id}
          recipeTitle={recipe.title}
          onClose={() => setCollabOpen(false)}
          onSessionCreated={handleSessionCreated}
        />
      )}
    </div>
  );
}
