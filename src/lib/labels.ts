import type { AutopsyCase, AutopsyEventType, Call, DomainType, MarketCode, PageState, Priority } from "@/types/genrank";

export const EVENT: Record<AutopsyEventType, { name: string; rule: string }> = {
  EXTINCT: { name: "소멸", rule: "지난주 1~5위였다가 이번 주 답에서 사라짐" },
  REPLACED: { name: "1위 교체", rule: "지난주 1위였다가 다른 이름에 밀림" },
  DROPPED: { name: "급락", rule: "한 주 만에 4계단 이상 내려감" },
};
export const DOMAIN: Record<DomainType, string> = { official: "공식 사이트", news: "언론", blog: "블로그", community: "커뮤니티", other: "그 밖의 사이트" };
export const PRIORITY: Record<Priority, string> = { HIGH: "먼저", MEDIUM: "다음", LOW: "나중" };
export const CALL: Record<Call, string> = {
  FIX: "고칠 때",
  WATCH: "한 주 더 보기",
  WAIT: "기다려도 될 때",
};
export const PAGE: Record<PageState, string> = { alive: "열림", gone: "지워짐", unknown: "확인 불가" };
export const MARKET: Record<MarketCode, { name: string; path: string; color: string }> = {
  KR: { name: "한국", path: "ko-kr", color: "#0891b2" },
  US: { name: "북미", path: "en-us", color: "#d97706" },
  JP: { name: "일본", path: "ja-jp", color: "#d1587f" },
};

export const rankText = (r: number | null) => (r === null ? "사라짐" : `${r}위`);
export const moveText = (c: Pick<AutopsyCase, "prevRank" | "currRank">) => `${c.prevRank}위 → ${rankText(c.currRank)}`;

const GENRANK = "https://www.genrank.com";
export const questionUrl = (slug: string) => `${GENRANK}/ko-kr/q/${encodeURIComponent(slug)}`;
export const brandUrl = (slug: string, market: MarketCode = "KR") => `${GENRANK}/${MARKET[market].path}/e/${encodeURIComponent(slug)}`;
/** 순위에 오른 답의 수가 한 주 사이에 어떻게 달라졌는지 */
export const spotText = (b: { prev: number; curr: number }) =>
  b.curr === 0 ? `지난주 답 ${b.prev}곳에서 순위에 들었고, 이번 주에는 순위에 든 답이 없습니다.`
    : b.prev === 0 ? `이번 주 답 ${b.curr}곳에서 새로 순위에 들었습니다.`
      : b.curr === b.prev ? `두 주 모두 답 ${b.curr}곳에서 순위에 들었습니다.`
        : `순위에 든 답이 ${b.prev}곳에서 ${b.curr}곳으로 ${b.curr < b.prev ? "줄었습니다" : "늘었습니다"}.`;

export const categoryUrl = (key: string, market: MarketCode = "KR") => `${GENRANK}/${MARKET[market].path}/c/${key}`;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
