"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import CollaborativeModal from "./CollaborativeModal";

interface Props {
  recipeId: string;
  recipeTitle: string;
  className?: string;
}

export default function CollaborativeTriggerButton({
  recipeId,
  recipeTitle,
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (searchParams?.get("collaborate") === "1") {
      setOpen(true);
    }
  }, [searchParams]);

  const handleSessionCreated = (sessionId: string) => {
    setOpen(false);
    router.push(`/recipes/${recipeId}/collab/${sessionId}`);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center rounded-full bg-yellow-400 px-5 py-2 font-semibold text-gray-900 shadow hover:bg-yellow-300 transition ${className}`}
      >
        👥 Collaborative Cooking Mode
      </button>
      {open && (
        <CollaborativeModal
          recipeId={recipeId}
          recipeTitle={recipeTitle}
          onClose={() => setOpen(false)}
          onSessionCreated={handleSessionCreated}
        />
      )}
    </>
  );
}

