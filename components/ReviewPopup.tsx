"use client";
import { useState } from "react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => void;
}

export default function ReviewPopup({ isOpen, onClose, onSubmit }: Props) {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-xl w-80 shadow-xl">
        <h2 className="text-xl font-semibold mb-3">Rate this Recipe</h2>

        <div className="mb-4 flex gap-2 text-2xl">
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              onClick={() => setRating(num)}
              className={num <= rating ? "text-yellow-500" : "text-gray-300"}
            >
              ★
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full border p-2 rounded outline-none"
          placeholder="Write your review..."
        />

        <div className="flex justify-end mt-4 gap-3">
          <button onClick={onClose} className="px-4 py-1 bg-gray-200 rounded">
            Skip
          </button>
          <button
            onClick={() => onSubmit(rating, comment)}
            className="px-4 py-1 bg-blue-600 text-white rounded"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
