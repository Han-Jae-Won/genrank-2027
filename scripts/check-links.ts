/**
 * 가장 새 주의 사건에서 빠졌거나 새로 들어온 인용 글을 한 번씩 열어, 살아 있는지와 브랜드 이름이 나오는지를
 * derived/links/{YYYY-WW}.json에 적는다. 글의 내용은 저장하지 않는다. 이미 확인한 주소는 다시 열지 않는다.
 * robots.txt가 막은 주소는 열지 않고 확인 불가로 둔다.
 */
import { join } from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { canonicalUrl } from "../src/lib/citations.ts";
import { allowed, judge, pageUrl } from "../src/lib/links.ts";
import type { AutopsyFile, LinkFile, PageCheck } from "../src/types/genrank.ts";
import { DERIVED, list, read, readIf, write } from "./io.ts";
import { entities } from "./load.ts";

const AGENT = "citation-link-check";
const HEADERS = { "user-agent": `Mozilla/5.0 (compatible; ${AGENT}/1.0)`, accept: "text/html,*/*;q=0.5", "accept-language": "ko,en;q=0.7" };
const WORKERS = 12, GAP_MS = 1200, TIMEOUT_MS = 15_000, MAX_BYTES = 3_000_000;
const UNKNOWN: PageCheck = { state: "unknown", status: 0, named: {} };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function body(res: Response): Promise<string | null> {
  const type = res.headers.get("content-type") ?? "";
  if (!/html|text\/plain/i.test(type) || !res.body) { await res.body?.cancel(); return null; }
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of Readable.fromWeb(res.body as ReadableStream) as AsyncIterable<Uint8Array>) { parts.push(part); size += part.length; if (size > MAX_BYTES) break; }
  const bytes = Buffer.concat(parts);
  const charset = type.match(/charset=["']?([\w-]+)/i)?.[1] ?? bytes.subarray(0, 2048).toString("latin1").match(/charset=["']?([\w-]+)/i)?.[1] ?? "utf-8";
  try { return new TextDecoder(charset).decode(bytes); } catch { return bytes.toString("utf8"); }
}

const open = (url: string) => fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
const robots = new Map<string, Promise<string | null>>();
/** 규칙이 없으면 빈 글, 규칙을 받지 못했으면 null */
function rulesOf(origin: string) {
  if (!robots.has(origin)) robots.set(origin, open(`${origin}/robots.txt`).then((r) => (r.ok ? r.text() : r.status < 500 ? "" : null)).catch(() => null));
  return robots.get(origin)!;
}

async function check(raw: string, brands: Record<string, string[]>): Promise<PageCheck> {
  try {
    const asked = pageUrl(raw), { origin, protocol, hostname } = new URL(asked);
    if (!/^https?:$/.test(protocol) || !/\.[a-z][\w-]*$/i.test(hostname)) return UNKNOWN;
    const rules = await rulesOf(origin);
    if (rules === null || !allowed(rules, AGENT, asked)) return UNKNOWN;
    const res = await open(asked);
    return judge({ status: res.status, asked, landed: res.url, html: await body(res) }, brands);
  } catch {
    return UNKNOWN;
  }
}

const file = list(join(DERIVED, "autopsies")).filter((f) => f.endsWith(".json")).at(-1);
if (!file) console.log("확인할 사건이 아직 없습니다.");
else {
  const { cases } = read<AutopsyFile>(join(DERIVED, "autopsies", file));
  const aliases = new Map(entities().map((e) => [e.slug, e.aliases]));
  const out = join(DERIVED, "links", file);
  const saved = readIf<LinkFile>(out, { checked: "", pages: {} });

  const jobs = new Map<string, { url: string; brands: Record<string, string[]> }>();
  for (const c of cases) for (const p of [...c.lostCitations, ...c.addedCitations]) {
    const key = canonicalUrl(p.url);
    if (saved.pages[key]) continue;
    const job = jobs.get(key) ?? { url: p.url, brands: {} };
    job.brands[c.brandSlug] = [c.brand, ...(aliases.get(c.brandSlug) ?? [])];
    if (c.rival) job.brands[c.rival.slug] = [c.rival.name, ...c.rival.aliases];
    jobs.set(key, job);
  }

  // 한 사이트에는 한 번에 하나씩, 쉬어 가며 연다.
  const hosts = new Map<string, string[]>();
  for (const [key, { url }] of jobs) { const host = URL.canParse(url) ? new URL(url).hostname : ""; hosts.set(host, [...(hosts.get(host) ?? []), key]); }
  const queue = [...hosts.values()].sort((a, b) => b.length - a.length);
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    for (let keys = queue.shift(); keys; keys = queue.shift()) for (const [i, key] of keys.entries()) {
      if (i) await sleep(GAP_MS);
      saved.pages[key] = await check(jobs.get(key)!.url, jobs.get(key)!.brands);
    }
  }));

  if (jobs.size) write(out, { checked: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }), pages: saved.pages });
  const count: Record<string, number> = {};
  for (const p of Object.values(saved.pages)) { const k = `${p.state} ${p.status}`; count[k] = (count[k] ?? 0) + 1; }
  console.log(`${file}: 새로 연 글 ${jobs.size}곳, 모두 ${Object.keys(saved.pages).length}곳`, count);
}
