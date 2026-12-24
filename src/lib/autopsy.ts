import type {
  Answer, AutopsyDetail, AutopsyEventType, AutopsyFile, Citation, Comeback, DomainType, EntityInfo, Later, Rank, RecoveryItem, Rival, WeekSnapshot,
} from "../types/genrank.ts";
import { missingFrom, withOfficial } from "./citations.ts";
import { excerpt, mentions, sameMaker, squash } from "./text.ts";
import { weekLabel } from "./week.ts";

const MAX_CASES = 80;
const PER_QUESTION = 3;
const RESERVED = 15;
/** 브랜드를 이만큼도 꼽지 않은 답은 추천 목록이 아니어서, 거기 없다고 사라졌다고 하지 않는다. */
const MIN_BRANDS = 3;

const ACTION: Record<DomainType, string> = {
  official: "지난주 인용된 공식 페이지가 지금도 열리는지, 제품명과 자주 묻는 질문이 최신인지 확인하세요.",
  news: "지난주 인용된 기사가 아직 열리는지 보고, 새로 나갈 보도나 인터뷰 일정을 확인하세요.",
  blog: "지난주 인용된 글이 지워졌거나 오래됐는지 보고, 최근 비교 글과 후기에 우리 이름이 있는지 확인하세요.",
  community: "지난주 인용된 글의 댓글을 읽고, 답하지 않은 질문이나 불만이 있는지 확인하세요.",
  other: "지도, 쇼핑, 목록 사이트에 등록한 우리 정보가 맞는지 확인하세요.",
};
const ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export function buildRecovery(lost: Citation[]): RecoveryItem[] {
  const groups = new Map<DomainType, Citation[]>();
  for (const c of lost) groups.set(c.type, [...(groups.get(c.type) ?? []), c]);
  return [...groups].map(([domainType, pages]): RecoveryItem => ({
    domainType, pages, lostCount: pages.length, action: ACTION[domainType],
    priority: domainType === "official" || domainType === "news" ? "HIGH" : pages.length >= 2 ? "MEDIUM" : "LOW",
  })).sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || b.lostCount - a.lostCount);
}

export function eventOf(prev: number, curr: number | null): AutopsyEventType | null {
  if (curr === null) return prev <= 5 ? "EXTINCT" : null;
  if (curr - prev >= 4) return "DROPPED";
  return prev === 1 && curr > 1 ? "REPLACED" : null;
}

type Brand = Pick<EntityInfo, "id" | "name"> & { aliases?: string[] };
export const listed = (a: Answer | undefined) => (a && a.brands.length >= MIN_BRANDS ? a : undefined);

/** 답에서 이 브랜드의 순위. 목록에는 없지만 글에 이름이 남아 있거나 같은 회사의 다른 제품이 있으면 undefined: 사라졌다고도 남았다고도 하지 않는다. */
export function rankIn(a: Answer | undefined, brand: Brand): number | null | undefined {
  if (!listed(a)) return undefined;
  const names = [brand.name, ...(brand.aliases ?? [])];
  const keys = new Set(names.map(squash));
  const hit = a!.brands.find((b) => b.id === brand.id || keys.has(squash(b.name)));
  if (hit) return hit.rank;
  return mentions(a!.text, names) || a!.brands.some((b) => sameMaker(names, [b.name])) ? undefined : null;
}

export const toRank = (r: number | null | undefined): Rank => (r === undefined ? "unsure" : r);

const othersIn = (answers: Answer[], ai: string, brand: Brand) => answers.filter((a) => a.ai !== ai && typeof rankIn(a, brand) === "number").length;

export const major = (v: string) => v.split(".")[0];

/** 오래된 주부터 넣는다. 마지막 두 주를 견준다. */
export function deriveAutopsies(snapshots: WeekSnapshot[], entities: EntityInfo[] = []): AutopsyFile {
  const now = snapshots.at(-1), before = snapshots.at(-2);
  if (!now || !before) return { summary: null, cases: [], measured: [] };
  const info = new Map(entities.map((e) => [e.id, e]));
  const weeks = snapshots.map((s) => s.week);
  let questions = 0, answers = 0, topSpots = 0, vanished = 0, steadySpots = 0, steadyVanished = 0, gone = 0, back = 0;
  const comeback: Comeback = [{ gone: 0, back: 0 }, { gone: 0, back: 0 }, { gone: 0, back: 0 }];
  const measured = new Set<string>();
  const all: AutopsyDetail[] = [];

  for (const topic of now.topics) {
    const same = snapshots.map((s) => s.topics.find((t) => t.slug === topic.slug && major(t.version) === major(topic.version)));
    const last = same.at(-2);
    if (!last) continue;
    questions++;
    const found = new Map<string, AutopsyDetail[]>();
    for (const a of [...last.answers, ...topic.answers]) for (const b of a.brands) measured.add(b.name);

    for (const first of same.at(-3)?.answers ?? []) for (const b of listed(first)?.brands ?? []) {
      const brand = { ...b, aliases: info.get(b.id)?.aliases };
      if (b.rank > 5 || rankIn(last.answers.find((a) => a.ai === first.ai), brand) !== null) continue;
      const again = rankIn(topic.answers.find((a) => a.ai === first.ai), brand);
      if (again === undefined) continue;
      gone++;
      if (again !== null) back++;
      const past = comeback[Math.min(othersIn(last.answers, first.ai, brand), 2)];
      past.gone++;
      if (again !== null) past.back++;
    }

    for (const prev of last.answers) {
      const curr = topic.answers.find((a) => a.ai === prev.ai);
      if (!listed(prev) || !listed(curr)) continue;
      answers++;
      for (const b of prev.brands) {
        const known = info.get(b.id);
        const brand = { id: b.id, name: b.name, aliases: known?.aliases };
        const at = rankIn(curr, brand);
        const earlier = rankIn(same.at(-3)?.answers.find((a) => a.ai === prev.ai), brand);
        const steady = earlier === undefined ? null : earlier !== null && earlier <= 5;
        if (b.rank <= 5 && at !== undefined) {
          topSpots++;
          if (at === null) vanished++;
          if (steady) { steadySpots++; if (at === null) steadyVanished++; }
        }
        const eventType = at === undefined ? null : eventOf(b.rank, at);
        if (!eventType || at === undefined) continue;

        const taker = eventType === "DROPPED" ? undefined
          : curr!.brands.find((x) => x.rank === (eventType === "REPLACED" ? 1 : b.rank) && x.id !== b.id);
        const names = [b.name, ...(known?.aliases ?? [])];
        // 1위가 같은 회사의 다른 제품으로 바뀐 것은 밀려난 것이 아니다.
        const ours = taker && sameMaker(names, [taker.name, ...(info.get(taker.id)?.aliases ?? [])]);
        if (ours && eventType === "REPLACED") continue;
        const site = known?.website ?? null;
        const lost = missingFrom(prev.citations, curr!.citations).map((c) => withOfficial(c, site));
        const about = (c: Citation) => Number(c.type === "official" || mentions(c.title, names));
        lost.sort((x, y) => about(y) - about(x));
        const detail: AutopsyDetail = {
          id: `${weekLabel(now.week).toLowerCase()}-${topic.slug}-${b.id.slice(0, 8)}`,
          brand: b.name, brandSlug: b.slug, topicId: topic.slug, question: topic.text,
          category: topic.category, categoryKey: topic.category, ai: prev.ai, eventType,
          prevWeek: before.week, currWeek: now.week, prevRank: b.rank, currRank: at,
          ...(taker && !ours ? { rival: rivalOf(taker, curr!, info.get(taker.id)?.aliases ?? []) } : {}),
          steady, lostBy: 1, others: othersIn(topic.answers, prev.ai, brand),
          prevExcerpt: excerpt(prev.text, names),
          currExcerpt: excerpt(curr!.text, at !== null ? names : taker ? [taker.name] : []),
          weeks,
          witnesses: [...new Set(same.flatMap((t) => t?.answers.map((a) => a.ai) ?? []))]
            .map((ai) => ({ ai, ranks: same.map((t) => toRank(rankIn(t?.answers.find((a) => a.ai === ai), brand))) }))
            .filter((w) => w.ranks.some((r) => typeof r === "number")),
          lostCitations: lost,
          addedCitations: missingFrom(curr!.citations, prev.citations).map((c) => withOfficial(c, site)),
          recoveryChecklist: buildRecovery(lost),
          prevText: prev.text, currText: curr!.text,
        };
        found.set(b.id, [...(found.get(b.id) ?? []), detail]);
      }
    }

    // 여러 AI에서 함께 떨어진 브랜드는 한 사건으로 묶고, 가장 뚜렷한 AI의 답을 내세운다.
    const merged = [...found.values()].map((list) => ({ ...list.sort(bySeverity)[0], lostBy: list.length }));
    all.push(...merged.sort(bySeverity).slice(0, PER_QUESTION));
  }

  return {
    summary: { prevWeek: before.week, currWeek: now.week, questions, answers, topSpots, vanished, steadySpots, steadyVanished, found: all.length, gone, back, comeback },
    cases: pick(all.sort(bySeverity)),
    measured: [...measured].sort(),
  };
}

const rivalOf = (b: Answer["brands"][number], a: Answer, aliases: string[]): Rival =>
  ({ name: b.name, slug: b.slug, aliases, excerpt: excerpt(a.text, [b.name, ...aliases], 200, a.brands.filter((x) => x.id !== b.id).map((x) => x.name)) });

/** 지난 사건의 브랜드를 가장 새 주의 같은 질문, 같은 AI의 답에서 다시 찾는다. */
export function laterOf(c: AutopsyDetail, newest: WeekSnapshot, entities: EntityInfo[] = []): Later | undefined {
  if (newest.week <= c.currWeek) return undefined;
  const aliases = entities.find((e) => e.slug === c.brandSlug)?.aliases;
  const answer = newest.topics.find((t) => t.slug === c.topicId)?.answers.find((a) => a.ai === c.ai);
  const rank = rankIn(answer, { id: "", name: c.brand, aliases });
  return rank === undefined ? undefined : { week: newest.week, rank };
}

/** 소멸이 많은 주에도 1위 교체와 급락이 목록에서 밀려나지 않게 자리를 남긴다. */
function pick(sorted: AutopsyDetail[]): AutopsyDetail[] {
  const kept = new Set((["REPLACED", "DROPPED"] as const).flatMap((t) => sorted.filter((c) => c.eventType === t).slice(0, RESERVED)));
  for (const c of sorted) if (kept.size < MAX_CASES) kept.add(c);
  return sorted.filter((c) => kept.has(c));
}

const TYPE = { EXTINCT: 0, REPLACED: 1, DROPPED: 2 };
function bySeverity(a: AutopsyDetail, b: AutopsyDetail) {
  return b.lostBy - a.lostBy || Number(b.steady ?? false) - Number(a.steady ?? false)
    || TYPE[a.eventType] - TYPE[b.eventType] || a.prevRank - b.prevRank || (a.id < b.id ? -1 : 1);
}
