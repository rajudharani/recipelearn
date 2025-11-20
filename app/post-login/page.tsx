"use client";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

export default function PostLoginPage() {
  const router = useRouter();
  const search = useSearchParams();
  const nextParam = search.get("next") || "/";
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "loading") return;
    if (status === "authenticated") {
      const dest = session?.user?.role === "admin" ? "/admin" : nextParam;
      router.replace(dest);
      return;
    }
    // If unauthenticated (e.g., opened directly), fall back to next
    if (status === "unauthenticated") {
      router.replace(nextParam);
    }
  }, [status, session, router, nextParam]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mb-4"></div>
        <p className="text-gray-600">Signing you in...</p>
      </div>
    </div>
  );
}


