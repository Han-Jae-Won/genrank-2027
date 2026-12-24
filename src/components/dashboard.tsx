"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CALL, EVENT, moveText, questionUrl } from "@/lib/labels";
import { useLoad } from "@/lib/load";
import { squash } from "@/lib/text";
import type { CaseCard, CaseRow } from "@/types/genrank";
import { type EventFilter, useGenRankStore } from "@/stores/useGenRankStore";
import { DiffView } from "./diff-view";
import { LoadNote } from "./load-note";
import { Recovery, RivalNote } from "./recovery";
import { Sources } from "./sources";

const FILTERS: [EventFilter, string][] = [["ALL", "전체"], ["EXTINCT", "소멸"], ["REPLACED", "1위 교체"], ["DROPPED", "급락"]];

export function CaseTitle({ c, as: H = "h2" }: { c: CaseCard; as?: "h1" | "h2" }) {
  return (
    <div>
      <p className="text-sm text-sub">{c.category}, {c.ai}</p>
      <H className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{c.brand} <span className="whitespace-nowrap text-gone">{moveText(c)}</span></H>
      <p className="mt-2 leading-7">
        “<a className="link" href={questionUrl(c.topicId)} target="_blank" rel="noreferrer">{c.question}</a>”
        {c.rival && <> 이 질문에서 그 자리는 이제 <strong>{c.rival.name}</strong>입니다.</>}
      </p>
      <div className="mt-4 rounded-md bg-tray p-4">
        <p className="font-bold">판정: <span className={c.verdict.call === "FIX" ? "text-gone" : "text-probe"}>{CALL[c.verdict.call]}</span></p>
        <p className="mt-1 text-sm leading-6">{c.verdict.reasons.join(" ")}</p>
        <details className="text-sm text-sub">
          <summary className="tap cursor-pointer">판정 기준</summary>
          <p className="leading-6">사라진 뒤에도 같은 질문에서 이 브랜드를 추천하는 다른 AI가 없으면 “{CALL.FIX}”, 한 곳이면 “{CALL.WATCH}”, 두 곳 이상이면 “{CALL.WAIT}”입니다. 다른 AI가 추천하고 있을수록 다음 주에 돌아온 비율이 높아서 이렇게 나눕니다. 순위만 내려간 사건은 “{CALL.WATCH}”로 둡니다. 견준 주가 아직 적으니 참고로만 쓰세요.</p>
        </details>
      </div>
    </div>
  );
}

function Row({ c, active, pick }: { c: CaseRow; active: boolean; pick: (id: string) => void }) {
  return (
    <li className={active ? "lg:bg-tray" : ""}>
      <Link href={`/autopsy/${c.id}`} aria-current={active || undefined}
        onClick={(e) => {
          // 넓은 화면에서는 그 자리에서 바꾸고, 휴대폰에서는 사건 페이지로 간다.
          if (e.metaKey || e.ctrlKey || e.shiftKey || !matchMedia("(min-width: 64rem)").matches) return;
          e.preventDefault();
          pick(c.id);
        }}
        className="block px-2 pt-3 hover:bg-tray">
        <span className="flex items-baseline justify-between gap-3">
          {c.currRank === null ? <del className="font-semibold decoration-gone decoration-2">{c.brand}</del> : <span className="font-semibold">{c.brand}</span>}
          <span className="shrink-0 text-sm text-gone">{moveText(c)}</span>
        </span>
        <span className="mt-0.5 block text-sm leading-6 text-ink">{c.question}</span>
        <span className="block text-sm leading-6 text-sub">{c.ai}, {CALL[c.verdict]}</span>
      </Link>
      <Sources className="px-2" question={c.topicId} brand={{ slug: c.brandSlug, name: c.brand }} category={{ key: c.categoryKey, name: c.category }} />
    </li>
  );
}

const FIRST = 8;

export function Dashboard({ rows, first, checkedOn }: { rows: CaseRow[]; first: CaseCard; checkedOn: string | null }) {
  const { eventFilter, setEventFilter, query, setQuery, selectedAutopsyId, selectAutopsy } = useGenRankStore();
  const [all, setAll] = useState(false);
  const shown = useMemo(() => {
    const q = squash(query);
    return rows.filter((c) => (eventFilter === "ALL" || c.eventType === eventFilter) && (!q || squash(c.brand + c.category + c.question).includes(q)));
  }, [rows, eventFilter, query]);
  const id = (shown.find((c) => c.id === selectedAutopsyId) ?? shown[0])?.id;
  const [load, retry] = useLoad<{ card: CaseCard }>(id && id !== first.id ? `/data/case/${id}` : null);
  const active = id === first.id ? first : load.state === "done" ? load.data.card : null;

  return (
    <div className="mt-4 grid gap-x-8 gap-y-10 lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[20rem_minmax(0,1fr)_20rem]">
      <section aria-label="사건 목록" className="min-w-0 lg:row-span-2 xl:row-span-1">
        <div role="group" aria-label="사건 종류" className="-mx-1 flex flex-wrap">
          {FILTERS.map(([value, name]) => (
            <button key={value} type="button" aria-pressed={eventFilter === value} onClick={() => setEventFilter(value)} title={value === "ALL" ? undefined : EVENT[value].rule}
              className="tap px-2.5 text-sm text-sub aria-pressed:font-bold aria-pressed:text-probe aria-pressed:underline aria-pressed:underline-offset-8">
              {name} {value === "ALL" ? rows.length : rows.filter((c) => c.eventType === value).length}
            </button>
          ))}
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="분야, 질문으로 좁히기" aria-label="사건 좁히기"
          className="mt-1 h-11 w-full rounded-md border border-line bg-tray px-3 text-base placeholder:text-sub" />
        <ul className="mt-3 divide-y divide-line border-y border-line lg:max-h-[70rem] lg:overflow-y-auto">
          {shown.slice(0, all ? undefined : FIRST).map((c) => <Row key={c.id} c={c} active={c.id === id} pick={selectAutopsy} />)}
          {!shown.length && (
            <li className="py-8 text-center text-sm text-sub">
              맞는 사건이 없습니다.<br />
              <button type="button" className="tap link" onClick={() => { setQuery(""); setEventFilter("ALL"); }}>전체 사건 보기</button>
            </li>
          )}
        </ul>
        {!all && shown.length > FIRST && <button type="button" onClick={() => setAll(true)} className="tap mt-2 w-full justify-center rounded-md border border-line font-semibold hover:bg-tray">나머지 {shown.length - FIRST}건 보기</button>}
      </section>
      {active ? (
        <>
          <section aria-label="원문 비교" className="hidden min-w-0 lg:block">
            <CaseTitle c={active} />
            {active.rival && <RivalNote rival={active.rival} className="mt-5" />}
            <div className="mt-5"><DiffView key={active.id} before={active.prevExcerpt} after={active.currExcerpt} prevWeek={active.prevWeek} currWeek={active.currWeek} /></div>
            <Sources question={active.topicId} brand={{ slug: active.brandSlug, name: active.brand }} category={{ key: active.categoryKey, name: active.category }} />
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={`/autopsy/${active.id}`} className="tap rounded-md bg-probe px-5 font-semibold text-ground">답변 전체와 주별 기록 보기</Link>
              <Link href={`/report/${active.id}`} className="tap rounded-md border border-line px-5 font-semibold hover:bg-tray">월요일 보고 한 장</Link>
            </div>
          </section>
          <aside aria-label="처방" className="hidden min-w-0 lg:col-start-2 lg:block xl:col-start-3"><Recovery item={active} checkedOn={checkedOn} /></aside>
        </>
      ) : id && <div className="hidden lg:block"><LoadNote load={load} retry={retry} what="사건을" /></div>}
    </div>
  );
}
