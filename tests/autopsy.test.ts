import { describe, expect, it } from "vitest";
import { buildRecovery, deriveAutopsies, eventOf, laterOf } from "../src/lib/autopsy.ts";
import { canonicalUrl, classify, missingFrom, withOfficial } from "../src/lib/citations.ts";
import { gapScore, isLocal } from "../src/lib/passport.ts";
import { excerpt, plain, sameMaker } from "../src/lib/text.ts";
import { weekLabel } from "../src/lib/week.ts";
import type { Answer, Citation, WeekSnapshot } from "../src/types/genrank.ts";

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
    expect(cases[0]).toMatchObject({ brand: "가나", eventType: "EXTINCT", replacedBy: "사아", steady: null });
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
  it("같은 회사의 다른 제품으로 바뀌면 사라졌다고 하지 않는다", () => {
    expect(run(["하기스 순한 기저귀", "다라", "마바"], ["하기스 새 기저귀", "다라", "마바"]).cases).toEqual([]);
    expect(sameMaker(["갤럭시 버즈 3 FE"], ["Galaxy Buds3 FE"])).toBe(true);
    expect(sameMaker(["셀본 76cm"], ["브라이튼 - 셀본 28인치"])).toBe(true);
    expect(sameMaker(["코베아"], ["스노우피크"])).toBe(false);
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
