import type { CaseCard } from "../types/genrank.ts";
import { CALL, moveText, PRIORITY, questionUrl } from "./labels.ts";
import { lostPages, stepsOf } from "./prescribe.ts";
import { weekName } from "./week.ts";

export interface Report { title: string; verdict: string; reasons: string[]; events: string[]; evidence: string[]; todo: string[]; source: string; origin: string }

/** 한 브랜드의 이번 주 사건들을 보고 한 장으로 줄인다. 첫 사건이 기준이다. */
export function reportOf(cases: CaseCard[], checkedOn: string | null): Report {
  const [c] = cases, { gone, named, unnamed, unknown } = lostPages(c);
  const evidence = [];
  if (c.lostCitations.length) evidence.push(`지난주 인용됐다가 빠진 글 ${c.lostCitations.length}곳${checkedOn ? `: 열림 ${named.length + unnamed.length}곳(우리 이름 있음 ${named.length}곳), 지워짐 ${gone.length}곳, 확인 불가 ${unknown.length}곳` : ""}`);
  if (c.rival) evidence.push(`그 자리에 온 브랜드: ${c.rival.name}`);
  if (c.addedCitations.length) evidence.push(`이번 주 새로 인용된 글 ${c.addedCitations.length}곳`);
  return {
    origin: questionUrl(c.topicId),
    title: `${c.brand}, ${weekName(c.currWeek)} AI 추천 보고`,
    verdict: CALL[c.verdict.call],
    reasons: c.verdict.reasons,
    events: cases.map((x) => `“${x.question}” ${x.ai}: ${moveText(x)}`),
    evidence,
    todo: stepsOf(c).map((s) => `[${PRIORITY[s.priority]}] ${s.name}: ${s.text}`),
    source: `측정 주 ${c.prevWeek} → ${c.currWeek}.${checkedOn ? ` 글은 ${checkedOn}에 확인.` : ""} 출처: GenRank.com`,
  };
}

export const reportText = (r: Report, url: string) => [
  r.title, "", `판정: ${r.verdict}`, ...r.reasons, "",
  "무슨 일이 있었나", ...r.events.map((x) => `- ${x}`), "",
  ...(r.evidence.length ? ["첫 사건의 증거", ...r.evidence.map((x) => `- ${x}`), ""] : []),
  ...(r.todo.length ? ["할 일", ...r.todo.map((x) => `- ${x}`), ""] : []),
  r.source, `원본: ${r.origin}`, url,
].join("\n");
