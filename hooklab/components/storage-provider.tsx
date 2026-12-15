"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  useStoredState,
  type StoredStateHook,
} from "@/lib/use-local-storage";

const StorageContext = createContext<StoredStateHook | null>(null);

export function StorageProvider({ children }: { children: ReactNode }) {
  const value = useStoredState();
  return (
    <StorageContext.Provider value={value}>
      {children}
      {value.error ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-center text-xs text-paper shadow-lg sm:bottom-6"
        >
          {value.error}
        </div>
      ) : null}
    </StorageContext.Provider>
  );
}

export function useStored(): StoredStateHook {
  const value = useContext(StorageContext);
  if (!value) throw new Error("useStored must be used inside StorageProvider");
  return value;
}
