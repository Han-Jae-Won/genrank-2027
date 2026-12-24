export type MarketCode = "KR" | "US" | "JP";
export type DomainType = "official" | "news" | "blog" | "community" | "other";
export type AutopsyEventType = "EXTINCT" | "DROPPED" | "REPLACED";
export type Priority = "HIGH" | "MEDIUM" | "LOW";

/** 인용됐던 글을 열어 본 결과. alive 열림, gone 지워짐, unknown 확인 불가 */
export type PageState = "alive" | "gone" | "unknown";
/** named: 브랜드 slug마다 그 글에 이름이 글자로 나오는지. 열린 글에만 있다. */
export interface PageCheck { state: PageState; status: number; named: Record<string, boolean> }
export interface LinkFile { checked: string; pages: Record<string, PageCheck> }
export interface Citation { url: string; domain: string; title: string; type: DomainType; check?: PageCheck }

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
/** 이 브랜드의 자리를 가져간 브랜드와, 이번 주 답이 그 브랜드를 말한 대목 */
export interface Rival { name: string; slug: string; aliases: string[]; excerpt: string }
export type Call = "FIX" | "WATCH" | "WAIT";
export interface Verdict { call: Call; reasons: string[] }
interface Past { gone: number; back: number }
/** 지난주에 사라진 자리가 이번 주에 돌아온 수. 사라진 주에 같은 질문에서 그 브랜드를 말한 다른 AI가 0곳, 1곳, 2곳 이상인 것으로 나눈다. */
export type Comeback = [Past, Past, Past];
/** 한 주의 순위. null은 답에 없었음, "unsure"는 있다고도 없다고도 할 수 없음 (JSON에 적히도록 undefined 대신 쓴다) */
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
  rival?: Rival;
  /** 바로 앞주에도 같은 AI가 1~5위로 꼽았는지. 앞주 자료가 없으면 null */
  steady: boolean | null;
  /** 이번 주에 이 브랜드를 빼거나 크게 내린 AI 수 */
  lostBy: number;
  /** 이번 주 같은 질문에서 이 브랜드를 아직 말하는 다른 AI 수 */
  others: number;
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
export type CaseCard = Omit<AutopsyDetail, "prevText" | "currText" | "witnesses" | "weeks" | "later"> & { verdict: Verdict };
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
  comeback: Comeback;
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

/* 브랜드, 질문, 분야별 화면 */
export interface Listed { key: string; name: string; slug: string; rank: number; /** 다른 주 답에는 없는 이름 */ only: boolean }
export interface QuestionPage {
  slug: string; text: string; category: string; categoryKey: string;
  answers: { ai: string; prev: Listed[]; curr: Listed[]; /** 두 답을 견줄 수 있는지 */ comparable: boolean }[];
}
export interface BrandSpot { topicId: string; question: string; ai: string; ranks: Rank[] }
export interface BrandPage {
  key: string; slug: string; name: string; aliases: string[]; categories: string[];
  /** 이름이 순위에 오른 답의 수 (질문 x AI) */
  prev: number; curr: number;
  spots: BrandSpot[];
}
export interface IndexFile { weeks: string[]; brands: BrandPage[]; questions: QuestionPage[] }
/** 첫 화면의 찾기에 쓰는 만큼 */
export type BrandHit = Pick<BrandPage, "key" | "name" | "aliases" | "prev" | "curr"> & { /** 따로 열리는 화면이 있는지 */ page: boolean; cases: { id: string; question: string; prevRank: number; currRank: number | null; verdict: Call }[] };
export interface BrandsFile { week: string; prevWeek: string; brands: BrandHit[] }
/** 사건 목록 한 줄 */
export type CaseRow = Pick<AutopsyCase, "id" | "brand" | "brandSlug" | "topicId" | "question" | "category" | "categoryKey" | "eventType" | "prevRank" | "currRank" | "ai"> & { verdict: Call };
