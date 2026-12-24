/** 빌드한 화면을 휴대폰 폭으로 열어 넘침, 누르는 곳의 크기, 글자 크기, 뜨는 시간을 재고 그림을 남긴다.
 *  npm run build && npx next start -p 3100 뒤에 node scripts/phone-check.mjs. Playwright가 있어야 한다. */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE ?? "http://localhost:3100";
const { brands } = await (await fetch(`${base}/data/brands.json`)).json();
const found = brands.find((b) => b.page && b.cases.some((c) => c.currRank === null));
const id = found.cases[0].id;
const map = await (await fetch(`${base}/sitemap.xml`)).text();
const first = (kind) => decodeURIComponent(map.match(new RegExp(`/${kind}/([^<]+)<`))[1]);
const pages = [["첫 화면", "/", "home"], ["사건", `/autopsy/${id}`, "case"], ["브랜드", `/brand/${found.key}`, "brand"], ["질문", `/question/${first("question")}`, "question"], ["분야", `/category/${first("category")}`, "category"], ["월요일 보고", `/report/${id}`, "report"], ["한·미·일 여권", "/passport", "passport"]];
mkdirSync("docs/phone", { recursive: true });

const browser = await chromium.launch(), rows = [], errors = [];
for (const width of [360, 390, 412]) for (const [name, path, file] of pages) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${name} ${width}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${name} ${width}: ${e.message}`));
  await page.goto(base + path, { waitUntil: "networkidle" });
  const m = await page.evaluate(async () => {
    const shown = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
    const inText = (e) => getComputedStyle(e).display === "inline";
    const targets = [...document.querySelectorAll("a,button,input:not([type=checkbox]),summary")].filter((e) => shown(e) && !inText(e));
    const texts = [...document.querySelectorAll("body *")].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const lcp = await new Promise((r) => { new PerformanceObserver((l) => r(l.getEntries().at(-1).startTime)).observe({ type: "largest-contentful-paint", buffered: true }); setTimeout(() => r(0), 1000); });
    return { over: document.documentElement.scrollWidth - innerWidth, small: targets.filter((e) => e.getBoundingClientRect().height < 43.5).length, targets: targets.length, font: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), lcp: Math.round(lcp) };
  });
  rows.push(`| ${name} | ${width}px | ${m.over}px | ${m.targets}개 중 ${m.small}개 | ${m.font}px | ${m.lcp}ms |`);
  if (width === 390) await page.screenshot({ path: `docs/phone/${file}.png` });
  if (width === 390 && process.env.FULL) await page.screenshot({ path: `/tmp/full-${file}.png`, fullPage: true });
  if (width === 390 && file === "home") {
    await page.fill("#brand", found.name);
    await page.waitForSelector("[aria-live] li");
    await page.locator("#brand").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 60));
    await page.screenshot({ path: "docs/phone/found.png" });
  }
  await context.close();
}
await browser.close();
writeFileSync("docs/phone-check.md", `# 휴대폰 화면을 잰 기록

\`scripts/phone-check.mjs\`가 빌드한 화면을 Chromium의 휴대폰 모드로 열어 잰 값입니다. 뜨는 시간은 같은 컴퓨터에서 잰 것이라 실제 통신망에서는 더 걸립니다.

| 화면 | 폭 | 가로 넘침 | 44px보다 낮은 단추와 링크 | 가장 작은 글자 | 가장 큰 내용이 뜬 시간 |
| --- | --- | --- | --- | --- | --- |
${rows.join("\n")}

콘솔 오류: ${errors.length}건. 문장 속에 섞인 링크는 단추로 세지 않았습니다.
`);
console.log(rows.join("\n"), errors);
