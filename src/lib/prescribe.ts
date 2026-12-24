/** 사건마다 고칠지 기다릴지와 할 일을 정한다. 같은 자료면 늘 같은 답이 나오도록 규칙만 쓴다. */
import type { AutopsyCase, Citation, Comeback, Priority, Verdict } from "../types/genrank.ts";

type Evidence = Pick<AutopsyCase, "brand" | "brandSlug" | "lostBy" | "steady" | "currRank" | "lostCitations" | "addedCitations" | "rival" | "recoveryChecklist">;

/** 이 수보다 적은 지난 기록으로는 돌아온 비율을 말하지 않는다. */
export const MIN_PAST = 10;

export function lostPages(c: Pick<Evidence, "lostCitations" | "brandSlug">) {
  const by = (test: (p: Citation) => boolean) => c.lostCitations.filter(test);
  return {
    gone: by((p) => p.check?.state === "gone"),
    named: by((p) => p.check?.state === "alive" && p.check.named[c.brandSlug] === true),
    unnamed: by((p) => p.check?.state === "alive" && p.check.named[c.brandSlug] !== true),
    unknown: by((p) => p.check?.state === "unknown"),
    unchecked: by((p) => !p.check),
  };
}

/** 이번 주에 새로 인용된 글 가운데, 자리를 가져간 브랜드는 나오고 우리는 안 나오는 글 */
export const rivalOnly = (c: Pick<Evidence, "addedCitations" | "brandSlug" | "rival">) =>
  c.addedCitations.filter((p) => c.rival && p.check?.state === "alive" && p.check.named[c.rival.slug] && p.check.named[c.brandSlug] === false);

export function verdictOf(c: Evidence, comeback?: Comeback): Verdict {
  const gone = lostPages(c).gone.length, together = c.lostBy > 1;
  const reasons = [
    together ? `AI ${c.lostBy}곳에서 함께 떨어졌습니다.` : "AI 한 곳에서만 떨어졌습니다.",
    c.steady === true ? "두 주 이어서 5위 안에 있던 자리입니다." : c.steady === false ? "그 앞주에는 5위 안에 없던 이름입니다." : "그 앞주 기록이 없어 꾸준했는지는 모릅니다.",
  ];
  if (gone) reasons.push(`인용됐던 글 ${gone}곳이 지워졌습니다.`);
  const past = together ? comeback?.together : comeback?.alone;
  if (c.currRank === null && past && past.gone >= MIN_PAST) reasons.push(`지난주에 ${together ? "여러 AI에서 함께" : "AI 한 곳에서만"} 사라졌던 ${past.gone}자리 중 ${past.back}자리가 이번 주에 돌아왔습니다.`);
  const score = Number(together) + Number(c.steady === true) + Number(gone > 0);
  return { call: score >= 2 ? "FIX" : score === 1 ? "WATCH" : "WAIT", reasons };
}

export interface Step { id: string; priority: Priority; name: string; text: string }

export function stepsOf(c: Evidence): Step[] {
  const { gone, named, unnamed, unknown, unchecked } = lostPages(c), only = rivalOnly(c);
  const steps: Step[] = [];
  const add = (id: string, n: number, priority: Priority, name: string, text: string) => { if (n) steps.push({ id, priority, name: `${name} ${n}곳`, text }); };
  if (unchecked.length === c.lostCitations.length) {
    for (const r of c.recoveryChecklist) steps.push({ id: r.domainType, priority: r.priority, name: `${NAME[r.domainType]} ${r.lostCount}곳`, text: r.action });
  } else {
    const own = gone.filter((p) => p.type === "official").length;
    add("gone", gone.length, "HIGH", "지워진 글", own ? `${own}곳은 우리 공식 사이트입니다. 같은 주소로 되살리거나 새 주소로 넘기세요.` : "같은 내용을 대신할 글이 있는지 찾고, 없으면 새로 마련하세요.");
    add("unnamed", unnamed.length, "MEDIUM", "살아 있지만 우리 이름이 없는 글", `고칠 수 있는 글이면 ${c.brand} 이야기를 넣어 달라고 부탁하세요. 그림 속 이름은 읽지 못합니다.`);
    add("unknown", unknown.length + unchecked.length, "MEDIUM", "열어 보지 못한 글", "자동 접속을 막은 곳입니다. 직접 열어 글이 남아 있는지 보세요.");
    add("named", named.length, "LOW", "살아 있고 우리 이름도 있는 글", "글은 그대로이고 이번 주 인용만 빠졌습니다. 글은 손대지 말고, 답변 문장이 어떻게 달라졌는지 보세요.");
  }
  if (c.rival && only.length) {
    steps.push({ id: "rival", priority: "HIGH", name: `${c.rival.name}만 나오는 새 글 ${only.length}곳`, text: `이번 주 AI가 새로 인용한 글입니다. ${c.brand} 이야기도 넣을 수 있는 곳인지 먼저 확인하세요.` });
  } else if (c.addedCitations.length) {
    steps.push({ id: "added", priority: "LOW", name: `새로 인용된 글 ${c.addedCitations.length}곳`, text: `이번 주 AI가 새로 인용한 글에 ${c.brand} 이야기가 있는지, 넣을 수 있는 곳인지 살펴보세요.` });
  }
  const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  return steps.sort((a, b) => order[a.priority] - order[b.priority]);
}
const NAME = { official: "공식 사이트", news: "언론", blog: "블로그", community: "커뮤니티", other: "그 밖의 사이트" };
