/** 두 주의 답을 브랜드마다, 질문마다 다시 묶는다. */
import type { BrandPage, EntityInfo, IndexFile, Listed, WeekSnapshot } from "../types/genrank.ts";
import { listed, major, rankIn, toRank } from "./autopsy.ts";

/** 브랜드 화면의 주소. 한글 slug는 id 앞부분을 쓴다. */
export const brandKeyOf = (b: { id: string; slug: string }) => (/^[a-z0-9-]+$/.test(b.slug) ? b.slug : b.id.slice(0, 8));

export function deriveIndex(snapshots: WeekSnapshot[], entities: EntityInfo[], categoryName: (key: string) => string): IndexFile {
  const now = snapshots.at(-1), before = snapshots.at(-2);
  if (!now || !before) return { weeks: [], brands: [], questions: [] };
  const info = new Map(entities.map((e) => [e.id, e]));
  const brands = new Map<string, BrandPage>();
  const questions: IndexFile["questions"] = [];

  for (const topic of now.topics) {
    const same = snapshots.map((s) => s.topics.find((t) => t.slug === topic.slug && major(t.version) === major(topic.version)));
    const last = same.at(-2);
    if (!last) continue;
    const category = categoryName(topic.category);
    const answers = [...new Set([...topic.answers, ...last.answers].map((a) => a.ai))].map((ai) => {
      const prev = last.answers.find((a) => a.ai === ai), curr = topic.answers.find((a) => a.ai === ai);
      const list = (a: typeof prev, other: typeof prev): Listed[] => (a?.brands ?? []).map((b) => ({
        key: brandKeyOf(b), name: b.name, slug: b.slug, rank: b.rank, only: rankIn(other, { ...b, aliases: info.get(b.id)?.aliases }) === null,
      }));
      return { ai, prev: list(prev, curr), curr: list(curr, prev), comparable: Boolean(listed(prev) && listed(curr)) };
    });
    questions.push({ slug: topic.slug, text: topic.text, category, categoryKey: topic.category, answers });

    for (const { ai } of answers) {
      const weekly = same.map((t) => t?.answers.find((a) => a.ai === ai));
      const seen = new Map([weekly.at(-2), weekly.at(-1)].flatMap((a) => a?.brands ?? []).map((b) => [b.id, b]));
      for (const b of seen.values()) {
        const aliases = info.get(b.id)?.aliases ?? [];
        const key = brandKeyOf(b);
        const page = brands.get(key) ?? { key, slug: b.slug, name: b.name, aliases: aliases.slice(0, 6), categories: [], prev: 0, curr: 0, spots: [] };
        // 두세 곳만 꼽은 짧은 답이라도, 이름이 순위에 있으면 있다고 적는다.
        const ranks = weekly.map((a) => a?.brands.find((x) => x.id === b.id)?.rank ?? toRank(rankIn(a, { ...b, aliases })));
        if (typeof ranks.at(-2) === "number") page.prev++;
        if (typeof ranks.at(-1) === "number") page.curr++;
        if (!page.categories.includes(topic.category)) page.categories.push(topic.category);
        page.spots.push({ topicId: topic.slug, question: topic.text, ai, ranks });
        brands.set(key, page);
      }
    }
  }
  return {
    weeks: snapshots.map((s) => s.week), questions,
    brands: [...brands.values()].sort((a, b) => b.curr + b.prev - a.curr - a.prev || (a.key < b.key ? -1 : 1)),
  };
}
