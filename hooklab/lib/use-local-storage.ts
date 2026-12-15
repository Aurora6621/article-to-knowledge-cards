"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createEmptyState, loadState, saveState } from "./storage";
import type { StoredState } from "./types";

export interface StoredStateHook {
  state: StoredState;
  ready: boolean;
  error: string | null;
  update: (recipe: (state: StoredState) => StoredState) => void;
}

const STORAGE_UNAVAILABLE =
  "浏览器禁用了本地存储，收藏和历史只在当前页面有效";

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function useStoredState(): StoredStateHook {
  const [state, setState] = useState<StoredState>(createEmptyState);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stateRef = useRef(state);

  // localStorage is only available after mount; reading it during render
  // would break hydration, so these synchronous updates are intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const storage = getStorage();
    if (!storage) {
      setError(STORAGE_UNAVAILABLE);
      setReady(true);
      return;
    }

    const stored = loadState(storage);
    stateRef.current = stored;
    setState(stored);
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const update = useCallback(
    (recipe: (previous: StoredState) => StoredState) => {
      const next = recipe(stateRef.current);
      stateRef.current = next;
      setState(next);

      const storage = getStorage();
      if (!storage) {
        setError(STORAGE_UNAVAILABLE);
        return;
      }

      const saved = saveState(storage, next);
      setError(
        saved ? null : "本地存储不可用或已满，改动只保留在当前页面",
      );
    },
    [],
  );

  return { state, ready, error, update };
}
