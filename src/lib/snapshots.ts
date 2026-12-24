import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { canonicalUrl } from "@/lib/citations";
import { verdictOf } from "@/lib/prescribe";
import type { AutopsyDetail, AutopsyFile, CaseCard, Citation, Comeback, LinkFile, PassportEntry } from "@/types/genrank";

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
export const passports = () => json<PassportEntry[]>("passports.json", []);

export function toCard(c: AutopsyDetail, comeback?: Comeback): CaseCard {
  const { prevText, currText, witnesses, weeks, later, ...card } = c;
  void prevText; void currText; void witnesses; void weeks; void later;
  return { ...card, verdict: verdictOf(c, comeback) };
}
