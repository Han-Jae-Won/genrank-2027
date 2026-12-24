import type { Citation, DomainType } from "../types/genrank.ts";

const BLOG = /(^|\.)(blog\.naver\.com|tistory\.com|brunch\.co\.kr|velog\.io|medium\.com|blogspot\.com|wordpress\.com|blog\.daum\.net|note\.com|ameblo\.jp|hatenablog\.com)$/;
const COMMUNITY = /(^|\.)(cafe\.naver\.com|kin\.naver\.com|dcinside\.com|clien\.net|ppomppu\.co\.kr|fmkorea\.com|theqoo\.net|reddit\.com|quora\.com|instiz\.net|82cook\.com|ruliweb\.com|chiebukuro\.yahoo\.co\.jp)$/;
const NEWS = /(^|\.)(news\.naver\.com|yna\.co\.kr|chosun\.com|joongang\.co\.kr|donga\.com|hani\.co\.kr|khan\.co\.kr|mk\.co\.kr|hankyung\.com|sedaily\.com|newsis\.com|news1\.kr)$/;

export const hostOf = (domain: string) => domain.toLowerCase().replace(/^(www|m)\./, "");

/** GenRank이 붙인 종류를 먼저 따르고, 포털 안의 블로그처럼 뭉뚱그려진 것만 도메인으로 가른다. 공식은 브랜드 사이트를 알아야 해서 withOfficial이 붙인다. */
export function classify(domain: string, type: string | null): DomainType {
  const host = hostOf(domain);
  if (BLOG.test(host)) return "blog";
  if (type === "community" || type === "social" || COMMUNITY.test(host)) return "community";
  if (type === "media" || NEWS.test(host)) return "news";
  return "other";
}

const TRACKING = /^(utm_.*|art|tc|fbclid|gclid|entry|viewType|srsltid|ref|from)$/i;

/** 같은 문서가 추적용 꼬리표만 달라졌을 때 사라진 것으로 세지 않도록 주소를 다듬는다. */
export function canonicalUrl(raw: string): string {
  try {
    const u = new URL(raw);
    const kept = [...u.searchParams].filter(([k]) => !TRACKING.test(k)).sort(([a], [b]) => (a < b ? -1 : 1));
    const query = new URLSearchParams(kept).toString();
    return `https://${hostOf(u.hostname)}${u.pathname.replace(/\/+$/, "")}${query ? `?${query}` : ""}`;
  } catch {
    return raw;
  }
}

export function missingFrom(from: Citation[], other: Citation[]): Citation[] {
  const seen = new Set(other.map((c) => canonicalUrl(c.url)));
  return from.filter((c) => {
    const url = canonicalUrl(c.url);
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

export function withOfficial(c: Citation, website: string | null): Citation {
  if (!website) return c;
  const host = hostOf(c.domain), own = hostOf(website);
  return host === own || host.endsWith(`.${own}`) ? { ...c, type: "official" } : c;
}
