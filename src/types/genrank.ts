export type MarketCode = "KR" | "US" | "JP";
export type DomainType = "official" | "news" | "blog" | "community" | "other";
export type AutopsyEventType = "EXTINCT" | "DROPPED" | "REPLACED";
export type Priority = "HIGH" | "MEDIUM" | "LOW";

export interface Citation { url: string; domain: string; title: string; type: DomainType }

/* GenRank API 응답 가운데 쓰는 부분 */
export interface RawResult {
  question: { slug: string; text: string };
  week_start: string;
  methodology_version: string;
  models: { model_id: string; name: string }[];
  responses: {
    model_id: string; status: string; response_text: string | null;
    entities: { id: string; slug: string; name: string; rank: number }[];
    citations: { url: string; domain: string; title: string | null; type: string | null }[];
  }[];
}
export interface RawRankings {
  week_start: string | null;
  rankings: { id: string; slug: string; name: string; rank: number }[];
}
export interface RawCitations {
  week_start: string | null;
  domains: { domain: string; type: string; responses: number }[];
}
export interface RawSnapshot {
  market: MarketCode;
  week: string;
  questions: { category: string; result: RawResult }[];
  categories: { key: string; rankings: RawRankings; citations: RawCitations }[];
}
export interface EntityInfo { id: string; slug: string; name: string; aliases: string[]; website: string | null }

/* 정규화한 한 주 */
export interface Answer {
  ai: string;
  text: string;
  brands: { id: string; slug: string; name: string; rank: number }[];
  citations: Citation[];
}
export interface Topic { slug: string; text: string; category: string; version: string; answers: Answer[] }
export interface WeekSnapshot { week: string; topics: Topic[] }

/* 부검 사건 */
export interface RecoveryItem {
  domainType: DomainType; lostCount: number; priority: Priority; action: string; pages: Citation[];
}
/** 순위. null은 답에 없음, "unsure"는 견줄 수 없음(답이 없거나, 글에 이름이나 같은 회사의 다른 제품이 남음) */
export type Rank = number | null | "unsure";
/** 같은 질문에서 이 브랜드를 말한 적이 있는 AI 한 곳의 기록 */
export interface Witness {
  ai: string;
  ranks: Rank[];
}
export interface AutopsyCase {
  id: string;
  brand: string;
  brandSlug: string;
  topicId: string;
  question: string;
  category: string;
  categoryKey: string;
  ai: string;
  eventType: AutopsyEventType;
  prevWeek: string;
  currWeek: string;
  prevRank: number;
  currRank: number | null;
  replacedBy?: string;
  /** 바로 앞주에도 같은 AI가 1~5위로 꼽았는지. 앞주 자료가 없으면 null */
  steady: boolean | null;
  /** 이번 주에 이 브랜드를 빼거나 크게 내린 AI 수 */
  lostBy: number;
  prevExcerpt: string;
  currExcerpt: string;
  weeks: string[];
  witnesses: Witness[];
  lostCitations: Citation[];
  addedCitations: Citation[];
  recoveryChecklist: RecoveryItem[];
}
export interface AutopsyDetail extends AutopsyCase { prevText: string; currText: string; later?: Later }
/** 지난 사건의 브랜드가 가장 새 주에 같은 AI의 답에 있는지 */
export interface Later { week: string; rank: number | null }
/** 목록에 싣는 만큼 */
export type CaseCard = Omit<AutopsyDetail, "prevText" | "currText" | "witnesses" | "weeks" | "later">;
export interface AutopsySummary {
  prevWeek: string;
  currWeek: string;
  questions: number;
  answers: number;
  /** 지난주 1~5위로 꼽힌 자리 (질문 x AI x 브랜드) */
  topSpots: number;
  vanished: number;
  /** 그중 두 주 이어서 1~5위였던 자리와, 거기서 사라진 수 */
  steadySpots: number;
  steadyVanished: number;
  found: number;
  /** 지난주에 사라졌던 자리와, 그중 이번 주에 같은 AI의 답으로 돌아온 수 */
  gone: number;
  back: number;
}
export interface AutopsyFile { summary: AutopsySummary | null; cases: AutopsyDetail[]; measured: string[] }

/* 한미일 여권 */
export interface PassportMarket {
  week: string; brands: { name: string; slug: string }[]; localDomainRatio: number; domains: { domain: string; share: number }[];
}
export interface PassportEntry {
  topicId: string; key: string; titleKo: string; titleEn: string; titleJa: string;
  gapScore: number;
  markets: Record<MarketCode, PassportMarket>;
}
