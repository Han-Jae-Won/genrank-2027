import { describe, expect, it } from "vitest";
import { buildRecovery, deriveAutopsies, eventOf, laterOf } from "../src/lib/autopsy.ts";
import { canonicalUrl, classify, missingFrom, withOfficial } from "../src/lib/citations.ts";
import { findingOf } from "../src/lib/finding.ts";
import { deriveIndex } from "../src/lib/index-pages.ts";
import { allowed, judge, type Opened, pageUrl } from "../src/lib/links.ts";
import { stepsOf, verdictOf } from "../src/lib/prescribe.ts";
import { gapScore, isLocal } from "../src/lib/passport.ts";
import { excerpt, plain, sameMaker } from "../src/lib/text.ts";
import { weekLabel } from "../src/lib/week.ts";
import type { Answer, Citation, Comeback, PageState, WeekSnapshot } from "../src/types/genrank.ts";

const cite = (url: string, type: Citation["type"] = "other"): Citation => ({ url, domain: new URL(url).hostname, title: url, type });
const answer = (names: string[], extra: Partial<Answer> = {}): Answer => ({
  ai: "AI-1", text: names.map((n, i) => `${i + 1}. ${n}`).join("\n"), citations: [],
  brands: names.map((name, i) => ({ id: name, slug: name, name, rank: i + 1 })), ...extra,
});
const week = (date: string, answers: Answer[], version = "7.1"): WeekSnapshot =>
  ({ week: date, topics: [{ slug: "q", text: "질문", category: "c", version, answers }] });
const run = (...lists: string[][]) => deriveAutopsies(lists.map((l, i) => week(`2026-12-${6 + i * 7}`, [answer(l)])));

describe("사건 분류", () => {
  it("설계서의 세 가지 기준을 따른다", () => {
    expect(eventOf(5, null)).toBe("EXTINCT");
    expect(eventOf(6, null)).toBeNull();
    expect(eventOf(2, 6)).toBe("DROPPED");
    expect(eventOf(2, 5)).toBeNull();
    expect(eventOf(1, 2)).toBe("REPLACED");
    expect(eventOf(1, 5)).toBe("DROPPED");
  });
  it("사라진 브랜드와 그 자리에 온 브랜드를 찾는다", () => {
    const { cases, summary } = run(["가나", "다라", "마바"], ["사아", "다라", "마바"]);
    expect(cases).toHaveLength(1);
    expect(cases[0]).toMatchObject({ brand: "가나", eventType: "EXTINCT", rival: { name: "사아" }, steady: null });
    expect(summary).toMatchObject({ topSpots: 3, vanished: 1 });
  });
  it("두 주 이어서 꼽혔는지 가린다", () => {
    expect(run(["가나", "다라", "마바"], ["가나", "다라", "마바"], ["사아", "다라", "마바"]).cases[0].steady).toBe(true);
    expect(run(["자차", "다라", "마바"], ["가나", "다라", "마바"], ["사아", "다라", "마바"]).cases[0].steady).toBe(false);
  });
  it("목록에는 없어도 글에 이름이 남아 있으면 사라졌다고 하지 않는다", () => {
    const curr = answer(["사아", "다라", "마바"]);
    curr.text += "\n가나 는 다음에 살펴보세요";
    expect(deriveAutopsies([week("2026-12-13", [answer(["가나", "다라", "마바"])]), week("2026-12-20", [curr])]).cases).toEqual([]);
  });
  it("추천 목록이 아닌 답, 측정 방식이 바뀐 주는 견주지 않는다", () => {
    const full = answer(["가나", "다라", "마바"]);
    expect(deriveAutopsies([week("2026-12-13", [full]), week("2026-12-20", [answer(["사아"])])]).cases).toEqual([]);
    expect(deriveAutopsies([week("2026-11-29", [full], "4.3"), week("2026-12-06", [answer(["사아", "자차", "카타"])], "7.0")]).summary?.questions).toBe(0);
  });
  it("여러 AI에서 함께 사라지면 한 사건으로 묶는다", () => {
    const both = (l: string[]) => [answer(l), answer(l, { ai: "AI-2" })];
    const { cases } = deriveAutopsies([week("2026-12-13", both(["가나", "다라", "마바"])), week("2026-12-20", both(["사아", "다라", "마바"]))]);
    expect(cases).toHaveLength(1);
    expect(cases[0].lostBy).toBe(2);
  });
  it("사라졌다가 돌아온 자리를 센다", () => {
    const lists = [["가나", "다라", "마바"], ["사아", "다라", "마바"], ["가나", "다라", "마바"]];
    expect(run(...lists).summary).toMatchObject({ gone: 1, back: 1 });
    const old = run(...lists.slice(0, 2)).cases[0];
    expect(laterOf(old, week("2026-12-20", [answer(lists[2])]))).toEqual({ week: "2026-12-20", rank: 1 });
    expect(laterOf(old, week("2026-12-13", [answer(lists[2])]))).toBeUndefined();
  });
  it("한 주뿐이면 사건도 요약도 없다", () => expect(run(["가나", "다라", "마바"])).toEqual({ summary: null, cases: [], measured: [] }));
});

describe("인용 출처", () => {
  it("종류를 나눈다", () => {
    expect(classify("m.blog.naver.com", "portal")).toBe("blog");
    expect(classify("cafe.naver.com", "community")).toBe("community");
    expect(classify("example.co.kr", "media")).toBe("news");
    expect(classify("map.naver.com", "directory")).toBe("other");
    expect(withOfficial(cite("https://shop.brand.com/a"), "brand.com").type).toBe("official");
    expect(withOfficial(cite("https://notbrand.com/a"), "brand.com").type).toBe("other");
  });
  it("꼬리표만 다른 주소는 같은 문서다", () => {
    expect(canonicalUrl("https://m.blog.naver.com/a/1?viewType=pc&utm_source=x")).toBe(canonicalUrl("http://blog.naver.com/a/1/"));
    expect(missingFrom([cite("https://cafe.naver.com/a/1?art=abc")], [cite("https://cafe.naver.com/a/1?art=def")])).toEqual([]);
    expect(canonicalUrl("https://a.com/x?id=1")).not.toBe(canonicalUrl("https://a.com/x?id=2"));
  });
  it("공식과 언론을 먼저, 그다음 많이 사라진 종류를 확인하게 한다", () => {
    const items = buildRecovery([cite("https://b.com/1", "blog"), cite("https://b.com/2", "blog"), cite("https://n.com/1", "news"), cite("https://o.com/1")]);
    expect(items.map((i) => [i.domainType, i.priority])).toEqual([["news", "HIGH"], ["blog", "MEDIUM"], ["other", "LOW"]]);
  });
});

describe("글과 주차", () => {
  it("서식만 걷고 낱말은 남긴다", () => {
    expect(plain("## 추천\n\n* **가나** ([공식](https://a.com/x_(y)))\n| 이름 | 값 |\n|---|---|\n| 다라 | 1 |")).toBe("추천\n\n• 가나 (공식)\n이름 · 값\n다라 · 1");
  });
  it("이름이 나온 곳부터 오린다", () => expect(excerpt("머리말\n\n가나: 좋다\n다라: 좋다", ["가나"])).toBe("가나: 좋다\n다라: 좋다"));
  it("일요일을 ISO 주차로 적는다", () => {
    expect(weekLabel("2026-12-20")).toBe("2026-W51");
    expect(weekLabel("2027-01-03")).toBe("2026-W53");
  });
});

describe("여권", () => {
  it("괴리도는 0에서 100", () => {
    expect(gapScore([["a", "b"], ["a", "b"], ["a", "b"]])).toBe(0);
    expect(gapScore([["a"], ["b"], ["c"]])).toBe(100);
  });
  it("현지 도메인을 가린다", () => {
    expect(isLocal("blog.naver.com", "KR")).toBe(true);
    expect(isLocal("rtings.com", "KR")).toBe(false);
    expect(isLocal("kakaku.com", "JP")).toBe(true);
    expect(isLocal("blog.naver.com", "US")).toBe(false);
  });
});

describe("출처 생사 확인", () => {
  const long = "크림 이야기를 길게 적은 글입니다. ".repeat(30);
  const open = (over: Partial<Opened>): Opened => ({ status: 200, asked: "https://a.kr/post/1", landed: "https://a.kr/post/1", html: `<body>${long} 가나 크림</body>`, ...over });
  const names = { gana: ["가나"], dara: ["다라"] };
  it("열린 글에서 이름을 찾는다", () => {
    expect(judge(open({}), names)).toEqual({ state: "alive", status: 200, named: { gana: true, dara: false } });
    expect(judge(open({ html: `<script>다라</script><p>${long}</p>` }), names).named.dara).toBe(false);
  });
  it("지워진 글과 확인할 수 없는 글을 가른다", () => {
    expect(judge(open({ status: 404 }), names).state).toBe("gone");
    expect(judge(open({ html: "<p>삭제되었거나 존재하지 않는 게시물입니다.</p>" }), names).state).toBe("gone");
    for (const over of [{ status: 403 }, { status: 503 }, { html: null }, { html: "<div id=root></div>" }, { landed: "https://a.kr/" }, { landed: "https://www.youtube.com/watch?v=1" }]) expect(judge(open(over), names).state).toBe("unknown");
  });
  it("네이버 블로그는 모바일 주소로 연다", () => {
    expect(pageUrl("https://blog.naver.com/abc/123?viewType=pc")).toBe("https://m.blog.naver.com/abc/123");
    expect(pageUrl("https://m.blog.naver.com/PostView.nhn?blogId=abc&logNo=123")).toBe("https://m.blog.naver.com/abc/123");
  });
  it("robots.txt를 따른다", () => {
    const rules = "User-agent: x\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/open\nDisallow: /*.pdf$";
    const ok = (path: string) => allowed(rules, "me", `https://a.kr${path}`);
    expect([ok("/a"), ok("/private/1"), ok("/private/open/1"), ok("/b.pdf"), ok("/b.pdf?x")]).toEqual([true, false, true, false, true]);
    expect(allowed(rules, "x", "https://a.kr/a")).toBe(false);
  });
});

it("자리를 가져간 브랜드의 대목은 다음 브랜드 앞에서 멈춘다", () => {
  expect(excerpt("1. 가나\n순합니다\n2. 다라\n쌉니다", ["가나"], 200, ["다라"])).toBe("1. 가나\n순합니다");
});

describe("판정과 처방", () => {
  const page = (n: number, state: PageState, named = {}): Citation => ({ ...cite(`https://a.kr/${n}`), check: { state, status: 200, named } });
  const item = { brand: "가나", brandSlug: "gana", lostBy: 1, others: 0, steady: false, currRank: null, lostCitations: [], addedCitations: [], recoveryChecklist: [] };
  it("아직 추천하는 다른 AI 수로 가른다", () => {
    expect([0, 1, 2, 4].map((others) => verdictOf({ ...item, others }).call)).toEqual(["FIX", "WATCH", "WAIT", "WAIT"]);
    expect(verdictOf({ ...item, currRank: 6 }).call).toBe("WATCH");
  });
  it("지난 기록이 적으면 돌아온 비율을 말하지 않는다", () => {
    const past = (gone: number) => [{ gone, back: 3 }, { gone: 0, back: 0 }, { gone: 0, back: 0 }] satisfies Comeback;
    expect(verdictOf(item, past(9)).reasons.join()).not.toContain("돌아온");
    expect(verdictOf(item, past(12)).reasons.join()).toContain("12자리 중 이번 주에 돌아온 것은 3자리(25%)");
  });
  it("같은 회사의 다른 제품으로 바뀌면 사라졌다고 하지 않는다", () => {
    expect(run(["하기스 순한 기저귀", "다라", "마바"], ["하기스 새 기저귀", "다라", "마바"]).cases).toEqual([]);
    expect(sameMaker(["갤럭시 버즈 3 FE"], ["Galaxy Buds3 FE"])).toBe(true);
    expect(sameMaker(["셀본 76cm"], ["브라이튼 - 셀본 28인치"])).toBe(true);
    expect(sameMaker(["코베아"], ["스노우피크"])).toBe(false);
  });
  it("사라진 주에 다른 AI가 추천하던 수로 돌아온 비율을 나눈다", () => {
    const [on, off] = [["가나", "다라", "마바"], ["사아", "다라", "마바"]];
    const w = (date: string, a: string[], b: string[]) => week(date, [answer(a), answer(b, { ai: "AI-2" })]);
    expect(deriveAutopsies([w("2026-12-06", on, on), w("2026-12-13", off, on), w("2026-12-20", on, on)]).summary?.comeback)
      .toEqual([{ gone: 0, back: 0 }, { gone: 1, back: 1 }, { gone: 0, back: 0 }]);
  });
  it("글의 상태와 자리를 가져간 브랜드에 맞춰 할 일을 낸다", () => {
    const steps = stepsOf({
      ...item, rival: { name: "다라", slug: "dara", aliases: [], excerpt: "" },
      lostCitations: [page(1, "gone"), page(2, "alive", { gana: true }), page(3, "alive", { gana: false })],
      addedCitations: [page(4, "alive", { gana: false, dara: true }), page(5, "alive", { gana: true, dara: true })],
    });
    expect(steps.map((s) => s.id)).toEqual(["gone", "rival", "unnamed", "named"]);
    expect(steps[1].name).toContain("1곳");
  });
  it("같은 글은 한 번만 센다", () => {
    expect(findingOf([{ brandSlug: "gana", lostCitations: [page(1, "gone"), page(2, "alive", { gana: true })] }, { brandSlug: "dara", lostCitations: [page(2, "alive", { dara: false }), page(3, "unknown")] }]))
      .toEqual({ pages: 3, alive: 1, gone: 1, unknown: 1, named: 1 });
    expect(findingOf([])).toBeNull();
  });
});

it("브랜드와 질문마다 다시 묶을 때, 견줄 수 없는 답을 빠진 답으로 세지 않는다", () => {
  const short = answer(["가나", "다라"], { ai: "AI-2" });
  const { brands, questions } = deriveIndex([week("2026-12-13", [answer(["가나", "다라", "마바"]), short]), week("2026-12-20", [answer(["사아", "다라", "마바"]), answer(["다라"], { ai: "AI-2" })])], [], (k) => k);
  const b = brands.find((x) => x.name === "가나")!;
  expect([b.prev, b.curr]).toEqual([2, 0]);
  expect(b.spots.map((s) => s.ranks)).toEqual([[1, null], [1, "unsure"]]);
  expect(questions[0].answers[0].prev.map((x) => x.only)).toEqual([true, false, false]);
  expect(questions[0].answers[1].comparable).toBe(false);
});

it("경쟁사 자기 사이트에는 부탁 글을 내지 않는다", () => {
  const p = (domain: string, type: Citation["type"]): Citation => ({ url: `https://${domain}/a`, domain, title: "글", type, check: { state: "alive", status: 200, named: { gana: false, good: true } } });
  const steps = stepsOf({ brand: "가나", brandSlug: "gana", lostBy: 1, others: 0, steady: null, currRank: null, lostCitations: [], recoveryChecklist: [],
    rival: { name: "GoodNotes", slug: "good", aliases: [], excerpt: "" }, addedCitations: [p("www.goodnotes.com", "other"), p("blog.naver.com", "blog")] });
  expect(steps[0].ask?.map((x) => x.domain)).toEqual(["blog.naver.com"]);
});
