import { FAVORITES_LIMIT, HISTORY_LIMIT } from "./config";
import type { Generation, HookCard, StoredState, StyleId } from "./types";

export const STORAGE_KEY = "hooklab:v1";

export function createEmptyState(): StoredState {
  return { version: 1, generations: [], favorites: [] };
}

function isStoredState(value: unknown): value is StoredState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<StoredState>;
  return (
    candidate.version === 1 &&
    Array.isArray(candidate.generations) &&
    Array.isArray(candidate.favorites)
  );
}

export function loadState(
  storage: Pick<Storage, "getItem">,
): StoredState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed: unknown = JSON.parse(raw);
    return isStoredState(parsed) ? parsed : createEmptyState();
  } catch {
    return createEmptyState();
  }
}

export function saveState(
  storage: Pick<Storage, "setItem">,
  state: StoredState,
): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function trimGenerations(generations: Generation[]): Generation[] {
  return generations.slice(0, HISTORY_LIMIT);
}

export function upsertGeneration(
  state: StoredState,
  generation: Generation,
): StoredState {
  const exists = state.generations.some((item) => item.id === generation.id);
  const generations = exists
    ? state.generations.map((item) =>
        item.id === generation.id ? generation : item,
      )
    : [generation, ...state.generations];
  return { ...state, generations: trimGenerations(generations) };
}

function mapGeneration(
  state: StoredState,
  generationId: string,
  recipe: (generation: Generation) => Generation,
): StoredState {
  return {
    ...state,
    generations: state.generations.map((generation) =>
      generation.id === generationId ? recipe(generation) : generation,
    ),
  };
}

export function replaceCard(
  state: StoredState,
  generationId: string,
  card: HookCard,
): StoredState {
  return mapGeneration(state, generationId, (generation) => {
    const exists = generation.cards.some((item) => item.styleId === card.styleId);
    const cards = exists
      ? generation.cards.map((item) =>
          item.styleId === card.styleId ? card : item,
        )
      : [...generation.cards, card];
    return {
      ...generation,
      cards,
      failedStyles: generation.failedStyles.filter(
        (styleId) => styleId !== card.styleId,
      ),
    };
  });
}

export function addFailedStyle(
  state: StoredState,
  generationId: string,
  styleId: StyleId,
): StoredState {
  return mapGeneration(state, generationId, (generation) => ({
    ...generation,
    failedStyles: generation.failedStyles.includes(styleId)
      ? generation.failedStyles
      : [...generation.failedStyles, styleId],
  }));
}

export function finalizeGeneration(
  state: StoredState,
  generationId: string,
  completedAt: number,
): StoredState {
  return mapGeneration(state, generationId, (generation) => ({
    ...generation,
    completedAt,
  }));
}

export function toggleFavorite(
  state: StoredState,
  card: HookCard,
): StoredState {
  const exists = state.favorites.some((item) => item.id === card.id);
  if (exists) {
    return {
      ...state,
      favorites: state.favorites.filter((item) => item.id !== card.id),
    };
  }
  return {
    ...state,
    favorites: [card, ...state.favorites].slice(0, FAVORITES_LIMIT),
  };
}

export function removeFavorite(
  state: StoredState,
  cardId: string,
): StoredState {
  return {
    ...state,
    favorites: state.favorites.filter((item) => item.id !== cardId),
  };
}

export function deleteGeneration(
  state: StoredState,
  generationId: string,
): StoredState {
  return {
    ...state,
    generations: state.generations.filter((item) => item.id !== generationId),
  };
}

export function clearHistory(state: StoredState): StoredState {
  return { ...state, generations: [] };
}
