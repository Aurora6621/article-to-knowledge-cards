import type { GenerationBrief, HookCard } from "./types";

export type Slot =
  | { status: "pending" }
  | { status: "card"; card: HookCard; regenerating: boolean }
  | { status: "error"; code: string; message: string; regenerating: boolean };

export interface GenerationState {
  phase: "idle" | "generating" | "done" | "aborted";
  generationId: string | null;
  brief: GenerationBrief | null;
  slots: Slot[];
}

export type GenerationAction =
  | { type: "begin"; brief: GenerationBrief }
  | { type: "start"; generationId: string }
  | { type: "card"; index: number; card: HookCard }
  | { type: "error"; index: number; code: string; message: string }
  | { type: "fatal"; code: string; message: string }
  | { type: "done"; aborted?: boolean }
  | { type: "regenerate-start"; index: number }
  | { type: "regenerate-success"; index: number; card: HookCard }
  | { type: "regenerate-error"; index: number; code: string; message: string }
  | { type: "reset" };

export const initialGenerationState: GenerationState = {
  phase: "idle",
  generationId: null,
  brief: null,
  slots: [],
};

function createSlots(): Slot[] {
  return Array.from({ length: 10 }, () => ({ status: "pending" }));
}

function updateSlot(
  slots: Slot[],
  index: number,
  recipe: (slot: Slot) => Slot,
): Slot[] {
  return slots.map((slot, i) => (i === index ? recipe(slot) : slot));
}

export function generationReducer(
  state: GenerationState,
  action: GenerationAction,
): GenerationState {
  switch (action.type) {
    case "begin":
      return {
        phase: "generating",
        generationId: null,
        brief: action.brief,
        slots: createSlots(),
      };

    case "start":
      return { ...state, generationId: action.generationId };

    case "card":
      return {
        ...state,
        slots: updateSlot(state.slots, action.index, () => ({
          status: "card",
          card: action.card,
          regenerating: false,
        })),
      };

    case "error":
      return {
        ...state,
        slots: updateSlot(state.slots, action.index, () => ({
          status: "error",
          code: action.code,
          message: action.message,
          regenerating: false,
        })),
      };

    case "fatal":
      return {
        ...state,
        phase: "aborted",
        slots: state.slots.map((slot) =>
          slot.status === "pending"
            ? {
                status: "error" as const,
                code: "CANCELLED",
                message: "已取消",
                regenerating: false,
              }
            : slot,
        ),
      };

    case "done":
      return {
        ...state,
        phase:
          action.aborted || state.phase === "aborted" ? "aborted" : "done",
      };

    case "regenerate-start":
      return {
        ...state,
        slots: updateSlot(state.slots, action.index, (slot) => {
          if (slot.status === "card") return { ...slot, regenerating: true };
          if (slot.status === "error") return { ...slot, regenerating: true };
          return slot;
        }),
      };

    case "regenerate-success":
      return {
        ...state,
        slots: updateSlot(state.slots, action.index, () => ({
          status: "card",
          card: action.card,
          regenerating: false,
        })),
      };

    case "regenerate-error":
      return {
        ...state,
        slots: updateSlot(state.slots, action.index, (slot) => {
          if (slot.status === "card") return { ...slot, regenerating: false };
          return {
            status: "error",
            code: action.code,
            message: action.message,
            regenerating: false,
          };
        }),
      };

    case "reset":
      return initialGenerationState;

    default:
      return state;
  }
}
