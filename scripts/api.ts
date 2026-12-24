/** GenRank API를 분당 한도 안에서 부른다. 받은 응답은 .cache에 두어, 중간에 멈춰도 같은 질문을 다시 세지 않는다. */
import { createHash } from "node:crypto";
import { readIf, write } from "./io.ts";

const BASE = process.env.GENRANK_API_BASE_URL || "https://www.genrank.com/api/v2";
const GAP_MS = 60_000 / 28;
export type Language = "ko" | "en" | "ja";
let next = 0;
export let calls = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 그 주에 재지 않은 질문이면 null */
export async function get<T>(path: string, language: Language, params: Record<string, string | number> = {}, keep = true): Promise<T | null> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error("GENRANK_API_KEY가 없습니다. .env.example을 보세요.");
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries({ language, ...params })) url.searchParams.set(k, String(v));
  const file = `.cache/${createHash("sha1").update(url.href).digest("hex")}.json`;
  if (keep) {
    const hit = readIf<{ body: T | null } | null>(file, null);
    if (hit) return hit.body;
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const start = Math.max(Date.now(), next);
    next = start + GAP_MS;
    await sleep(start - Date.now());
    calls++;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30_000) });
    if (res.ok || res.status === 404) {
      const body = res.ok ? ((await res.json()) as T) : null;
      if (keep) write(file, { body });
      return body;
    }
    const error = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
    if ((res.status !== 429 && res.status < 500) || error.code === "QUOTA_EXCEEDED") throw new Error(`GenRank ${res.status} ${error.code}: ${error.error}`);
    next = Date.now() + (Number(res.headers.get("retry-after")) || 20) * 1000;
  }
  throw new Error(`GenRank이 응답하지 않습니다: ${path}`);
}
