"use client";

import Link from "next/link";
import { useMemo } from "react";
import { EVENT, moveText, questionUrl } from "@/lib/labels";
import { squash } from "@/lib/text";
import type { CaseCard } from "@/types/genrank";
import { type EventFilter, useGenRankStore } from "@/stores/useGenRankStore";
import { DiffView } from "./diff-view";
import { Recovery } from "./recovery";

const FILTERS: [EventFilter, string][] = [["ALL", "전체"], ["EXTINCT", "소멸"], ["REPLACED", "1위 교체"], ["DROPPED", "급락"]];

export function CaseTitle({ c, as: H = "h2" }: { c: CaseCard; as?: "h1" | "h2" }) {
  return (
    <div>
      <p className="text-sm text-sub">{c.category}, {c.ai}</p>
      <H className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{c.brand} <span className="whitespace-nowrap text-gone">{moveText(c)}</span></H>
      <p className="mt-2 leading-7">
        “<a className="link" href={questionUrl(c.topicId)} target="_blank" rel="noreferrer">{c.question}</a>”
        {c.replacedBy && <> 이 질문에서 그 자리는 이제 <strong>{c.replacedBy}</strong>입니다.</>}
      </p>
      <p className="mt-1 text-sm leading-6 text-sub">
        {c.steady === true && "두 주 이어서 5위 안에 있다가 떨어졌습니다. "}
        {c.steady === false && "그 앞주에는 5위 안에 없던 이름이라, 잠깐 나왔다 사라진 것일 수 있습니다. "}
        {c.lostBy > 1 && `AI ${c.lostBy}곳에서 함께 떨어졌습니다.`}
      </p>
    </div>
  );
}

export function Dashboard({ cases }: { cases: CaseCard[] }) {
  const { eventFilter, setEventFilter, query, setQuery, selectedAutopsyId, selectAutopsy } = useGenRankStore();
  const shown = useMemo(() => {
    const q = squash(query);
    return cases.filter((c) => (eventFilter === "ALL" || c.eventType === eventFilter) && (!q || squash(c.brand + c.category + c.question).includes(q)));
  }, [cases, eventFilter, query]);
  const active = shown.find((c) => c.id === selectedAutopsyId) ?? shown[0];

  return (
    <div className="mt-6 grid gap-x-8 gap-y-10 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)_20rem]">
      <section aria-label="사건 목록" className="min-w-0 lg:row-span-2 xl:row-span-1">
        <div role="group" aria-label="사건 종류" className="-mx-1 flex flex-wrap">
          {FILTERS.map(([value, name]) => (
            <button key={value} type="button" aria-pressed={eventFilter === value} onClick={() => setEventFilter(value)} title={value === "ALL" ? undefined : EVENT[value].rule}
              className="tap px-2.5 text-sm text-sub aria-pressed:font-bold aria-pressed:text-probe aria-pressed:underline aria-pressed:underline-offset-8">
              {name} {value === "ALL" ? cases.length : cases.filter((c) => c.eventType === value).length}
            </button>
          ))}
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="브랜드, 분야로 좁히기" aria-label="사건 찾기"
          className="mt-1 h-11 w-full rounded-md border border-line bg-tray px-3 text-base placeholder:text-sub" />
        <ul className="mt-3 max-h-[26rem] divide-y divide-line overflow-y-auto border-y border-line lg:max-h-[70rem]">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/autopsy/${c.id}`} aria-current={active?.id === c.id || undefined}
                onClick={(e) => {
                  // 넓은 화면에서는 그 자리에서 바꾸고, 휴대폰에서는 사건 페이지로 간다.
                  if (e.metaKey || e.ctrlKey || e.shiftKey || !matchMedia("(min-width: 64rem)").matches) return;
                  e.preventDefault();
                  selectAutopsy(c.id);
                }}
                className="block px-2 py-3 hover:bg-tray lg:aria-[current]:bg-tray">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{c.brand}</span>
                  <span className="shrink-0 text-sm text-gone">{moveText(c)}</span>
                </span>
                <span className="block text-sm text-sub">{EVENT[c.eventType].name}, {c.category}</span>
              </Link>
            </li>
          ))}
          {!shown.length && (
            <li className="py-8 text-center text-sm text-sub">
              맞는 사건이 없습니다.<br />
              <button type="button" className="tap link" onClick={() => { setQuery(""); setEventFilter("ALL"); }}>전체 사건 보기</button>
            </li>
          )}
        </ul>
      </section>
      {active && (
        <>
          <section aria-label="원문 비교" className="min-w-0">
            <CaseTitle c={active} />
            <div className="mt-5"><DiffView key={active.id} before={active.prevExcerpt} after={active.currExcerpt} prevWeek={active.prevWeek} currWeek={active.currWeek} /></div>
            <Link href={`/autopsy/${active.id}`} className="tap mt-4 rounded-md bg-probe px-5 font-semibold text-ground">답변 전체와 주별 기록 보기</Link>
          </section>
          <aside aria-label="처방" className="min-w-0 lg:col-start-2 xl:col-start-3"><Recovery item={active} /></aside>
        </>
      )}
    </div>
  );
}
