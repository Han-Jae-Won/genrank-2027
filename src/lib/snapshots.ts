import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { AutopsyDetail, AutopsyFile, CaseCard, PassportEntry } from "@/types/genrank";

const DERIVED = path.join(/* turbopackIgnore: true */ process.cwd(), process.env.SNAPSHOT_DIR ?? "data/snapshots", "derived");

async function json<T>(file: string, or: T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(DERIVED, file), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return or;
    throw e;
  }
}

/** 새 주가 앞에 온다. */
async function editions(): Promise<AutopsyFile[]> {
  const files = await readdir(path.join(DERIVED, "autopsies")).catch(() => [] as string[]);
  return Promise.all(files.filter((f) => f.endsWith(".json")).sort().reverse()
    .map((f) => json<AutopsyFile>(`autopsies/${f}`, { summary: null, cases: [], measured: [] })));
}

export const latestEdition = async () => (await editions())[0] ?? { summary: null, cases: [], measured: [] };
export const allCases = async () => (await editions()).flatMap((e) => e.cases);
export const caseById = async (id: string) => (await allCases()).find((c) => c.id === id);
export const passports = () => json<PassportEntry[]>("passports.json", []);

export function toCard(c: AutopsyDetail): CaseCard {
  const { prevText, currText, witnesses, weeks, later, ...card } = c;
  void prevText; void currText; void witnesses; void weeks; void later;
  return card;
}
