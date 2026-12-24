import type { RawSnapshot, WeekSnapshot } from "../types/genrank.ts";
import { classify } from "./citations.ts";
import { plain } from "./text.ts";

export function normalizeWeek(raw: RawSnapshot): WeekSnapshot {
  return {
    week: raw.week,
    // 다른 주의 답을 이번 주 것으로 세지 않는다.
    topics: raw.questions.filter((q) => q.result.week_start === raw.week).map(({ category, result }) => {
      const name = new Map(result.models.map((m) => [m.model_id, m.name]));
      return {
        slug: result.question.slug, text: result.question.text, category, version: result.methodology_version,
        answers: result.responses.filter((r) => r.status === "ok" && r.response_text).map((r) => ({
          ai: name.get(r.model_id) ?? r.model_id,
          text: plain(r.response_text!),
          brands: [...r.entities].sort((a, b) => a.rank - b.rank),
          citations: r.citations.map((c) => ({ url: c.url, domain: c.domain, title: c.title ?? c.domain, type: classify(c.domain, c.type) })),
        })),
      };
    }),
  };
}
