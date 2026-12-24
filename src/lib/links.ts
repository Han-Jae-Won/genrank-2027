/** 인용됐던 글을 열어 본 결과를 가른다. 확실하지 않으면 모두 unknown(확인 불가)이다. */
import type { PageCheck, PageState } from "../types/genrank.ts";
import { mentions } from "./text.ts";

/** 글자가 이보다 적으면 화면을 스크립트로 그리는 사이트이거나 확인 창이라, 글이 있는지 알 수 없다. */
const ENOUGH = 300;
const DELETED = /(게시물|게시글|포스트|글|페이지|상품|문서)[^.\n]{0,16}(삭제|존재하지 않|찾을 수 없)|(삭제되었거나|존재하지 않는)[^.\n]{0,16}(게시물|게시글|포스트|글|페이지|상품|문서)|page not found|404 not found/i;

/** 지워진 영상도 똑같이 200으로 답하는 곳 */
const ALWAYS_OPEN = /(^|\.)(youtube\.com|youtu\.be)$/;

/** 네이버 블로그는 PC 주소로 열면 빈 틀만 와서, 같은 글의 모바일 주소로 연다. */
export function pageUrl(raw: string): string {
  const u = new URL(raw);
  if (!/^(m\.)?blog\.naver\.com$/.test(u.hostname)) return u.href;
  const [, id, no] = u.pathname.match(/^\/([\w-]+)\/(\d+)/) ?? [null, u.searchParams.get("blogId"), u.searchParams.get("logNo")];
  return id && no ? `https://m.blog.naver.com/${id}/${no}` : u.href;
}

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const code = (n: number) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ");
export function htmlText(html: string): string {
  const described = [...html.matchAll(/<meta[^>]+(?:og:title|og:description|name=["']description)[^>]*>/gi)].map((m) => m[0].match(/content=(["'])(.*?)\1/i)?.[2] ?? "");
  const body = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<[^>]+>/g, " ");
  return [...described, body].join("\n")
    .replace(/&#(\d+);/g, (_, n: string) => code(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n: string) => code(parseInt(n, 16)))
    .replace(/&(\w+);/g, (all, n: string) => ENTITY[n] ?? all)
    .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}

export interface Opened { status: number; asked: string; landed: string; html: string | null }

export function judge(page: Opened, brands: Record<string, string[]>): PageCheck {
  const as = (state: PageState, named: Record<string, boolean> = {}): PageCheck => ({ state, status: page.status, named });
  if (page.status === 404 || page.status === 410) return as("gone");
  if (page.status !== 200 || page.html === null) return as("unknown");
  if (ALWAYS_OPEN.test(new URL(page.landed).hostname)) return as("unknown");
  const deep = (u: string) => { const { pathname, search } = new URL(u); return pathname.replace(/\/+$/, "") + search !== ""; };
  if (deep(page.asked) && !deep(page.landed)) return as("unknown");
  const text = htmlText(page.html);
  if (text.length < 1500 && DELETED.test(text)) return as("gone");
  if (text.length < ENOUGH) return as("unknown");
  return as("alive", Object.fromEntries(Object.entries(brands).map(([slug, names]) => [slug, mentions(text, names)])));
}

/** robots.txt가 이 프로그램에 그 주소를 허락하는지. 가장 길게 맞는 규칙을 따르고, 길이가 같으면 허락이 이긴다. */
export function allowed(robots: string, agent: string, url: string): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let open = false;
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = line.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    const k = key?.toLowerCase();
    if (k === "user-agent") {
      if (!open) groups.push({ agents: [], rules: [] });
      groups.at(-1)!.agents.push(value.toLowerCase());
      open = true;
    } else if (k === "allow" || k === "disallow") {
      open = false;
      if (value) groups.at(-1)?.rules.push({ allow: k === "allow", path: value });
    }
  }
  const mine = groups.filter((g) => g.agents.includes(agent.toLowerCase()));
  const rules = (mine.length ? mine : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  const { pathname, search } = new URL(url);
  const matches = (path: string) => {
    const end = path.endsWith("$");
    const body = (end ? path.slice(0, -1) : path).split(/\*+/).map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
    return new RegExp(`^${body}${end ? "$" : ""}`).test(pathname + search);
  };
  const best = rules.filter((r) => matches(r.path)).sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return best?.allow ?? true;
}
