import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { canonicalUrl } from "@/lib/citations";
import { verdictOf } from "@/lib/prescribe";
import type { AutopsyDetail, AutopsyFile, BrandPage, BrandsFile, CaseCard, CaseRow, Citation, Comeback, IndexFile, LinkFile, PassportEntry } from "@/types/genrank";

const DERIVED = path.join(/* turbopackIgnore: true */ process.cwd(), process.env.SNAPSHOT_DIR ?? "data/snapshots", "derived");

async function json<T>(file: string, or: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(DERIVED, file), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return or;
    throw e;
  }
}

export type Edition = AutopsyFile & { checked: string | null };
const EMPTY: Edition = { summary: null, cases: [], measured: [], checked: null };

/** 사건의 인용 출처에, 그 글을 열어 본 결과를 붙인다. */
async function edition(file: string): Promise<Edition> {
  const [data, links] = await Promise.all([json<AutopsyFile>(`autopsies/${file}`, EMPTY), json<LinkFile | null>(`links/${file}`, null)]);
  if (!links) return { ...data, checked: null };
  const mark = (c: Citation): Citation => { const check = links.pages[canonicalUrl(c.url)]; return check ? { ...c, check } : c; };
  return { ...data, checked: links.checked, cases: data.cases.map((c) => ({ ...c, lostCitations: c.lostCitations.map(mark), addedCitations: c.addedCitations.map(mark) })) };
}

/** 새 주가 앞에 온다. */
async function editions(): Promise<Edition[]> {
  const files = await readdir(path.join(DERIVED, "autopsies")).catch(() => [] as string[]);
  return Promise.all(files.filter((f) => f.endsWith(".json")).sort().reverse().map(edition));
}

export const latestEdition = async () => (await editions())[0] ?? EMPTY;
export const allCases = async () => (await editions()).flatMap((e) => e.cases);
export const editionOf = async (week: string) => (await editions()).find((e) => e.summary?.currWeek === week) ?? EMPTY;
export const caseById = async (id: string) => (await allCases()).find((c) => c.id === id);
export const index = () => json<IndexFile>("index.json", { weeks: [], brands: [], questions: [] });
export const passports = () => json<PassportEntry[]>("passports.json", []);

export function toCard(c: AutopsyDetail, comeback?: Comeback): CaseCard {
  const { prevText, currText, witnesses, weeks, later, ...card } = c;
  void prevText; void currText; void witnesses; void weeks; void later;
  return { ...card, verdict: verdictOf(c, comeback) };
}

export const toRow = (c: CaseCard): CaseRow => ({
  id: c.id, brand: c.brand, brandSlug: c.brandSlug, topicId: c.topicId, question: c.question, category: c.category, categoryKey: c.categoryKey,
  eventType: c.eventType, prevRank: c.prevRank, currRank: c.currRank, ai: c.ai, verdict: c.verdict.call,
});

export async function latestCards(): Promise<CaseCard[]> {
  const { cases, summary } = await latestEdition();
  return cases.map((c) => toCard(c, summary?.comeback));
}

/** 답 한 곳에만 한 번 나온 이름은 따로 화면을 만들지 않는다. */
export async function brandPages(): Promise<BrandPage[]> {
  const [{ brands }, cards] = await Promise.all([index(), latestCards()]);
  const cased = new Set(cards.map((c) => c.brandSlug));
  return brands.filter((b) => b.spots.length >= 2 || cased.has(b.slug));
}

export async function brandsFile(): Promise<BrandsFile> {
  const [{ brands, weeks }, pages, cards] = await Promise.all([index(), brandPages(), latestCards()]);
  const paged = new Set(pages.map((p) => p.key));
  return {
    prevWeek: weeks.at(-2) ?? "", week: weeks.at(-1) ?? "",
    brands: brands.map(({ key, slug, name, aliases, prev, curr }) => ({
      key, name, aliases, prev, curr, page: paged.has(key),
      cases: cards.filter((c) => c.brandSlug === slug).map((c) => ({ id: c.id, question: c.question, prevRank: c.prevRank, currRank: c.currRank, verdict: c.verdict.call })),
    })),
  };
}
