import type { Listed, QuestionPage } from "@/types/genrank";
import { weekName } from "@/lib/week";

const TOP = 5;

function Names({ title, items, kind, mark }: { title: string; items: Listed[]; kind: "gone" | "new"; mark?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-sub">{title}</p>
      <ol className="mt-1 divide-y divide-line border-y border-line">
        {items.slice(0, TOP).map((b, i) => (
          <li key={i} className="flex gap-2 py-2 text-[15px] leading-6">
            <span className="w-4 shrink-0 tabular-nums text-sub">{b.rank}</span>
            {b.only && kind === "gone" ? <del className={`text-gone decoration-2 ${b.slug === mark ? "font-bold" : ""}`}>{b.name}</del>
              : b.only ? <span><ins className="font-semibold text-new no-underline">{b.name}</ins> <span className="whitespace-nowrap text-[13px] text-sub">새로 옴</span></span>
                : <span>{b.name}</span>}
          </li>
        ))}
        {!items.length && <li className="py-2 text-sm leading-6 text-sub">순위로 꼽은 브랜드가 없습니다.</li>}
      </ol>
    </div>
  );
}

/** 한 AI가 두 주에 꼽은 1~5위. 다른 주 답에 없는 이름에 줄을 긋거나 새로 왔다고 적는다. */
export function Swap({ answer, prevWeek, currWeek, mark }: { answer: QuestionPage["answers"][number]; prevWeek: string; currWeek: string; mark?: string }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 sm:gap-x-8">
      <Names title={weekName(prevWeek)} items={answer.prev} kind="gone" mark={mark} />
      <Names title={weekName(currWeek)} items={answer.curr} kind="new" />
    </div>
  );
}
