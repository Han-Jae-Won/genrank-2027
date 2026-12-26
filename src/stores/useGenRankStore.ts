import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AutopsyEventType } from "@/types/genrank";

export type EventFilter = "ALL" | AutopsyEventType;
export type DiffViewMode = "side-by-side" | "inline";

interface GenRankState {
  eventFilter: EventFilter;
  query: string;
  selectedAutopsyId: string | null;
  diffViewMode: DiffViewMode;
  /** 매주 다시 볼 브랜드 이름 */
  watched: string[];
  /** 사건마다 확인을 마친 처방 */
  checked: Record<string, string[]>;
  setEventFilter: (filter: EventFilter) => void;
  setQuery: (query: string) => void;
  selectAutopsy: (id: string) => void;
  setDiffViewMode: (view: DiffViewMode) => void;
  toggleWatch: (brand: string) => void;
  toggleCheck: (caseId: string, item: string) => void;
}

const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export const useGenRankStore = create<GenRankState>()(persist((set) => ({
  eventFilter: "ALL",
  query: "",
  selectedAutopsyId: null,
  diffViewMode: "inline",
  watched: [],
  checked: {},
  setEventFilter: (eventFilter) => set({ eventFilter }),
  setQuery: (query) => set({ query }),
  selectAutopsy: (selectedAutopsyId) => set({ selectedAutopsyId }),
  setDiffViewMode: (diffViewMode) => set({ diffViewMode }),
  toggleWatch: (brand) => set((s) => ({ watched: flip(s.watched, brand) })),
  toggleCheck: (id, item) => set((s) => ({ checked: { ...s.checked, [id]: flip(s.checked[id] ?? [], item) } })),
}), {
  name: "brand-autopsy", version: 2,
  // 1판은 지켜보는 브랜드를 { name }으로 적었다. 이름만 옮긴다.
  migrate: (old) => {
    const s = old as Omit<GenRankState, "watched"> & { watched?: (string | { name: string })[] };
    return { ...s, watched: (s.watched ?? []).map((w) => (typeof w === "string" ? w : w.name)) };
  },
  partialize: ({ watched, checked, diffViewMode }) => ({ watched, checked, diffViewMode }),
}));
