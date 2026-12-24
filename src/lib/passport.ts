import type { MarketCode, PassportEntry, PassportMarket, RawCitations, RawRankings, RawSnapshot } from "../types/genrank.ts";
import { hostOf } from "./citations.ts";
import { squash } from "./text.ts";

export const MARKETS: MarketCode[] = ["KR", "US", "JP"];
const TOP = 5;

/** 나라 도메인이 아니어도 그 나라 서비스인 곳. 미국은 나라 도메인을 거의 쓰지 않아, 한국과 일본 것이 아닌 일반 도메인을 현지로 본다. */
const HOME: Record<"KR" | "JP", RegExp> = {
  KR: /(\.kr$|(^|\.)(naver\.com|daum\.net|tistory\.com|kakao\.com|coupang\.com|danawa\.com|oliveyoung\.com|dcinside\.com|hankyung\.com|chosun\.com|musinsa\.com|11st\.co\.kr)$)/,
  JP: /(\.jp$|(^|\.)(rakuten\.com|kakaku\.com|note\.com|my-best\.com|mybest\.com|cosme\.net|hatenablog\.com|yodobashi\.com)$)/,
};
export function isLocal(domain: string, market: MarketCode): boolean {
  const host = hostOf(domain);
  if (market === "US") return !HOME.KR.test(host) && !HOME.JP.test(host) && !/\.(cn|de|fr|uk|au|ca|in|it|es)$/.test(host);
  return HOME[market].test(host);
}

function market(code: MarketCode, week: string, rankings: RawRankings, citations: RawCitations): PassportMarket {
  const total = citations.domains.reduce((n, d) => n + d.responses, 0);
  const local = citations.domains.filter((d) => isLocal(d.domain, code)).reduce((n, d) => n + d.responses, 0);
  return {
    week: rankings.week_start ?? week,
    brands: rankings.rankings.slice(0, TOP).map((r) => ({ name: r.name, slug: r.slug })),
    localDomainRatio: total ? local / total : 0,
    domains: citations.domains.slice(0, 5).map((d) => ({ domain: d.domain, share: total ? d.responses / total : 0 })),
  };
}

export type Aliases = Record<string, string>;
/** 제품이 아니라 회사나 상표로 견준다. 이름의 첫 낱말을 쓰고, 나라마다 다른 표기(소니, Sony, ソニー)는 aliases로 묶는다. */
export function brandKey(name: string, aliases: Aliases): string {
  const word = squash(name.trim().split(/[\s(]+/)[0]);
  return aliases[word] ?? word;
}

/** 1위가 다른 나라 쌍의 비율 50점 + 상위 5곳이 겹치지 않는 비율 50점 */
export function gapScore(lists: string[][]): number {
  let pairs = 0, first = 0, apart = 0;
  for (let i = 0; i < lists.length; i++) for (let j = i + 1; j < lists.length; j++) {
    const a = new Set(lists[i]), b = new Set(lists[j]);
    const both = [...a].filter((x) => b.has(x)).length;
    pairs++;
    if (lists[i][0] !== lists[j][0]) first++;
    apart += 1 - both / (a.size + b.size - both);
  }
  return pairs ? Math.round((50 * first + 50 * apart) / pairs) : 0;
}

interface MapRow { topicId: string; key: string; ko: string; en: string; ja: string }
export function derivePassports(raw: Partial<Record<MarketCode, RawSnapshot>>, map: MapRow[], aliases: Aliases = {}): PassportEntry[] {
  return map.flatMap((row) => {
    const markets = {} as Record<MarketCode, PassportMarket>;
    for (const code of MARKETS) {
      const c = raw[code]?.categories.find((x) => x.key === row.key);
      if (!c || !c.rankings.rankings.length) return [];
      markets[code] = market(code, raw[code]!.week, c.rankings, c.citations);
    }
    return [{
      topicId: row.topicId, key: row.key, titleKo: row.ko, titleEn: row.en, titleJa: row.ja, markets,
      gapScore: gapScore(MARKETS.map((m) => markets[m].brands.map((b) => brandKey(b.name, aliases)))),
    }];
  }).sort((a, b) => b.gapScore - a.gapScore);
}
