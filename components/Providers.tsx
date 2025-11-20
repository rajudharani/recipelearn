"use client";

import { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { SavedRecipesProvider } from "@/context/SavedRecipesContext";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <SavedRecipesProvider>
      {children}
      </SavedRecipesProvider>
    </SessionProvider>
  );
}
