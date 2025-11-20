"use client";

import { useEffect } from "react";

export default function InterceptNavigation({
  onAttemptLeave,
}: {
  onAttemptLeave: () => void;
}) {
  useEffect(() => {
    const handler = (e: any) => {
      const link = e.target.closest("a");
      if (!link) return;

      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      e.preventDefault();
      onAttemptLeave();
    };

    document.addEventListener("click", handler);

    return () => document.removeEventListener("click", handler);
  }, [onAttemptLeave]);

  return null;
}
