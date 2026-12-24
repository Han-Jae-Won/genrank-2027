import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AutopsyEventType } from "@/types/genrank";

export type EventFilter = "ALL" | AutopsyEventType;
export type DiffViewMode = "side-by-side" | "inline";

export interface Watched { key: string; name: string; prev: number; curr: number }

interface GenRankState {
  eventFilter: EventFilter;
  query: string;
  selectedAutopsyId: string | null;
  diffViewMode: DiffViewMode;
  /** 매주 다시 볼 브랜드. prev와 curr은 마지막으로 확인했을 때의 값이다. */
  watched: Watched[];
  /** 마지막으로 확인한 측정 주 */
  seenWeek: string | null;
  /** 사건마다 확인을 마친 처방 */
  checked: Record<string, string[]>;
  setEventFilter: (filter: EventFilter) => void;
  setQuery: (query: string) => void;
  selectAutopsy: (id: string) => void;
  setDiffViewMode: (view: DiffViewMode) => void;
  toggleWatch: (brand: Watched, week: string) => void;
  markSeen: (week: string, now: Watched[]) => void;
  toggleCheck: (caseId: string, item: string) => void;
}

const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export const useGenRankStore = create<GenRankState>()(persist((set) => ({
  eventFilter: "ALL",
  query: "",
  selectedAutopsyId: null,
  diffViewMode: "inline",
  watched: [],
  seenWeek: null,
  checked: {},
  setEventFilter: (eventFilter) => set({ eventFilter }),
  setQuery: (query) => set({ query }),
  selectAutopsy: (selectedAutopsyId) => set({ selectedAutopsyId }),
  setDiffViewMode: (diffViewMode) => set({ diffViewMode }),
  toggleWatch: ({ key, name, prev, curr }, week) => set((s) => ({
    seenWeek: s.seenWeek ?? week,
    watched: s.watched.some((w) => w.key === key) ? s.watched.filter((w) => w.key !== key) : [...s.watched, { key, name, prev, curr }],
  })),
  markSeen: (seenWeek, now) => set((s) => ({
    seenWeek, watched: s.watched.map((w) => { const b = now.find((x) => x.key === w.key); return { ...w, prev: b?.prev ?? 0, curr: b?.curr ?? 0 }; }),
  })),
  toggleCheck: (id, item) => set((s) => ({ checked: { ...s.checked, [id]: flip(s.checked[id] ?? [], item) } })),
}), {
  name: "brand-autopsy", version: 1,
  // 처음 판은 이름만 적어 두어, 지금 자료와 이어지지 않는다.
  migrate: (old) => ({ ...(old as GenRankState), watched: [], seenWeek: null }),
  partialize: ({ watched, seenWeek, checked, diffViewMode }) => ({ watched, seenWeek, checked, diffViewMode }),
}));
