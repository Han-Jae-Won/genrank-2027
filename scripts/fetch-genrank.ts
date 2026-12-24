/**
 * KR, US, JP의 새 측정 주를 raw/{YYYY-WW}/{market}.json에 저장한다. 저장한 주는 다시 쓰지 않는다.
 * 한국은 매주, 미국과 일본은 매달 측정한다. 처음에는 한국의 지난 3주를 받는다.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { MarketCode, RawCitations, RawRankings, RawResult, RawSnapshot } from "../src/types/genrank.ts";
import { weekLabel } from "../src/lib/week.ts";
import { calls, get, type Language } from "./api.ts";
import { RAW, read, readIf, write } from "./io.ts";

const PER_CATEGORY = 6;
const BACKFILL = 3;
const LANGUAGE: Record<MarketCode, Language> = { KR: "ko", US: "en", JP: "ja" };
const keys = read<{ key: string }[]>("data/category-map.json").map((c) => c.key);

interface Runs { runs: { week_start: string; status: string }[] }
interface Questions { questions: { slug: string; status: string; intent: string; rank: { score: number | null } | null }[] }
type Picked = { category: string; slug: string }[];

/** 주마다 같은 질문을 견주도록 고른 질문을 파일에 적어 둔다. */
async function questions(): Promise<Picked> {
  const saved = readIf<Picked>("data/questions.json", []);
  if (saved.length) return saved;
  const picked: Picked = [];
  for (const category of keys) {
    const res = await get<Questions>(`/categories/${category}/questions`, "ko", { limit: 50 });
    const usable = (res?.questions ?? []).filter((q) => q.status === "active").sort((a, b) => (b.rank?.score ?? 0) - (a.rank?.score ?? 0));
    picked.push(...usable.slice(0, PER_CATEGORY).map((q) => ({ category, slug: q.slug })));
  }
  write("data/questions.json", picked, 2);
  return picked;
}

/** 쓰는 항목만 남긴다. 값은 바꾸지 않는다. */
const trim = (r: RawResult): RawResult => ({
  question: { slug: r.question.slug, text: r.question.text },
  week_start: r.week_start, methodology_version: r.methodology_version,
  models: r.models.map(({ model_id, name }) => ({ model_id, name })),
  responses: r.responses.map(({ model_id, status, response_text, entities, citations }) => ({
    model_id, status, response_text,
    entities: entities.map(({ id, slug, name, rank }) => ({ id, slug, name, rank })),
    citations: citations.map(({ url, domain, title, type }) => ({ url, domain, title, type })),
  })),
});

async function categories(language: Language, week: string) {
  const out: RawSnapshot["categories"] = [];
  for (const key of keys) {
    const rankings = await get<RawRankings>(`/categories/${key}/rankings`, language, { limit: 10, week });
    const citations = await get<RawCitations>(`/categories/${key}/citations`, language, { limit: 50, urls: 0, week });
    if (!rankings || !citations) continue;
    out.push({
      key,
      rankings: { week_start: rankings.week_start, rankings: rankings.rankings.map(({ id, slug, name, rank }) => ({ id, slug, name, rank })) },
      citations: { week_start: citations.week_start, domains: citations.domains.map(({ domain, type, responses }) => ({ domain, type, responses })) },
    });
  }
  return out;
}

for (const market of ["KR", "US", "JP"] as const) {
  const language = LANGUAGE[market];
  const runs = await get<Runs>("/runs", language, { weeks: 26 }, false);
  const done = [...new Set((runs?.runs ?? []).filter((r) => r.status === "completed").map((r) => r.week_start))].sort().reverse();
  const asked = process.env.EDITION_OVERRIDE;
  const weeks = asked ? done.filter((w) => weekLabel(w) === asked) : done.slice(0, market === "KR" ? BACKFILL : 1);
  if (!weeks.length) console.log(`${market}: 끝난 측정 주가 없습니다.`);
  for (const week of weeks) {
    const path = join(RAW, weekLabel(week), `${market}.json`);
    if (existsSync(path)) { console.log(`${market} ${week}: 이미 있음`); continue; }
    const snapshot: RawSnapshot = { market, week, questions: [], categories: [] };
    if (market === "KR") {
      for (const { category, slug } of await questions()) {
        const result = await get<RawResult>(`/questions/${slug}/results`, language, { week });
        if (result) snapshot.questions.push({ category, result: trim(result) });
      }
    }
    if (week === weeks[0]) snapshot.categories = await categories(language, week);
    if (!snapshot.questions.length && !snapshot.categories.length) { console.log(`${market} ${week}: 자료 없음, 저장하지 않음`); continue; }
    write(path, snapshot);
    console.log(`${market} ${week}: 질문 ${snapshot.questions.length}개, 카테고리 ${snapshot.categories.length}개`);
  }
}
console.log(`GenRank 호출 ${calls}번`);
