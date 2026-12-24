import type { CaseCard } from "../types/genrank.ts";
import { canonicalUrl } from "./citations.ts";
import { lostPages } from "./prescribe.ts";

export interface Finding { pages: number; alive: number; gone: number; unknown: number; named: number }

/** 사건들에서 빠진 인용 글을 주소마다 한 번만 센다. named는 사라진 브랜드의 이름이 아직 나오는 글이다. */
export function findingOf(cases: Pick<CaseCard, "lostCitations" | "brandSlug">[]): Finding | null {
  const sets = { alive: new Set<string>(), gone: new Set<string>(), unknown: new Set<string>(), named: new Set<string>() };
  const add = (set: Set<string>, pages: { url: string }[]) => pages.forEach((p) => set.add(canonicalUrl(p.url)));
  for (const c of cases) {
    const p = lostPages(c);
    add(sets.alive, [...p.named, ...p.unnamed]); add(sets.gone, p.gone); add(sets.unknown, p.unknown); add(sets.named, p.named);
  }
  const { alive, gone, unknown, named } = sets;
  const opened = alive.size + gone.size;
  return opened ? { pages: opened + unknown.size, alive: alive.size, gone: gone.size, unknown: unknown.size, named: named.size } : null;
}
