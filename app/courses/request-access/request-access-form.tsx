"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RequestAccessForm() {
  const [motivation, setMotivation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/courses/request-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivation }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to submit request");
        return;
      }
      router.push("/not-approved");
      router.refresh();
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Why would you like access?
        </label>
        <textarea
          value={motivation}
          onChange={(e) => setMotivation(e.target.value)}
          className="w-full border border-gray-200 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-yellow-300 min-h-[140px]"
          placeholder="Share what you hope to learn, the skills you want to develop, or how you’ll use the courses."
          maxLength={1000}
          required
        />
        <p className="text-xs text-gray-400 mt-1">
          {motivation.length}/1000 characters
        </p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-yellow-400 text-black font-semibold py-3 rounded-lg hover:bg-yellow-300 disabled:opacity-70"
      >
        {submitting ? "Submitting..." : "Send request"}
      </button>
    </form>
  );
}


