import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { MarketCode, RawSnapshot } from "../src/types/genrank.ts";

export const ROOT = process.env.SNAPSHOT_DIR ?? "data/snapshots";
export const RAW = join(ROOT, "raw");
export const NORMALIZED = join(ROOT, "normalized");
export const DERIVED = join(ROOT, "derived");

export const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
export const readIf = <T>(path: string, or: T): T => (existsSync(path) ? read<T>(path) : or);
export function write(path: string, value: unknown, indent?: number) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, indent)}\n`);
}
export const list = (dir: string) => (existsSync(dir) ? readdirSync(dir).sort() : []);

/** 저장해 둔 주를 오래된 것부터 */
export const rawPaths = (market: MarketCode) => list(RAW).map((w) => join(RAW, w, `${market}.json`)).filter((p) => existsSync(p));
export const readRaw = (path: string) => read<RawSnapshot>(path);
