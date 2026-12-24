"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CALL, rankText, spotText } from "@/lib/labels";
import { useLoad } from "@/lib/load";
import { squash } from "@/lib/text";
import { daysBetween, weekName } from "@/lib/week";
import type { BrandHit, BrandsFile } from "@/types/genrank";
import { useGenRankStore } from "@/stores/useGenRankStore";
import { LoadNote } from "./load-note";

/** 측정 자료가 올라오는 다음 월요일 오후 1시(한국 시간) */
function nextMonday(currWeek: string): Date {
  const first = Date.parse(`${currWeek}T04:00:00Z`) + 8 * 86_400_000;
  const late = Math.max(0, Math.ceil((Date.now() - first) / (7 * 86_400_000)));
  return new Date(first + late * 7 * 86_400_000);
}
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

function saveCalendar(brands: string[], currWeek: string) {
  const start = nextMonday(currWeek);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//brand-autopsy//KO", "BEGIN:VEVENT", `UID:${stamp(start)}@brand-autopsy`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`, "DURATION:PT15M", "RRULE:FREQ=WEEKLY", `SUMMARY:AI 답변에서 사라졌는지 확인: ${brands.join("\\, ").slice(0, 60)}`, `URL:${location.origin}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "부검실-월요일-확인.ics";
  a.click();
  URL.revokeObjectURL(a.href);
}

function search(brands: BrandHit[], query: string): BrandHit[] {
  const q = squash(query);
  if (q.length < 2) return [];
  const names = (b: BrandHit) => [b.name, ...b.aliases].map(squash);
  const score = (b: BrandHit) => { const n = names(b); return n.includes(q) ? 0 : n.some((x) => x.startsWith(q)) ? 1 : n.some((x) => x.includes(q)) ? 2 : 3; };
  return brands.map((b) => ({ b, s: score(b) })).filter((x) => x.s < 3).sort((x, y) => x.s - y.s).map((x) => x.b);
}

function Result({ b, week }: { b: BrandHit; week: string }) {
  const saved = useGenRankStore((s) => s.watched.some((w) => w.key === b.key)), toggle = useGenRankStore((s) => s.toggleWatch);
  return (
    <li className="py-4">
      <p className="text-lg font-bold leading-7">{b.name}</p>
      <p className={`leading-7 ${b.curr < b.prev ? "text-gone" : ""}`}>{spotText(b)}</p>
      {b.cases.slice(0, 2).map((c) => (
        <Link key={c.id} href={`/autopsy/${c.id}`} className="block py-1.5 leading-6"><span className="link">{c.question}</span> <span className="whitespace-nowrap">{c.prevRank}위 → {rankText(c.currRank)}</span>, 판정: {CALL[c.verdict]}</Link>
      ))}
      <div className="mt-2 flex flex-wrap gap-3">
        {b.page && <Link href={`/brand/${b.key}`} className="tap rounded-md bg-probe px-4 font-semibold text-ground">어느 답에서 빠졌는지 보기</Link>}
        <button type="button" aria-pressed={saved} onClick={() => toggle({ key: b.key, name: b.name, prev: b.prev, curr: b.curr }, week)} className="tap rounded-md border border-line px-4 font-semibold hover:bg-tray">{saved ? "지켜보기 그만" : "매주 지켜보기"}</button>
      </div>
    </li>
  );
}

/** 첫 화면에서 우리 브랜드가 이번 주 답에 남아 있는지 바로 답한다. */
export function Lookup({ currWeek, examples }: { currWeek: string; examples: { key: string; name: string }[] }) {
  const { watched, seenWeek, markSeen, toggleWatch } = useGenRankStore();
  const [name, setName] = useState("");
  const [load, retry] = useLoad<BrandsFile>("/data/brands.json");
  const brands = load.state === "done" ? load.data.brands : null;
  const hits = useMemo(() => (brands ? search(brands, name) : []), [brands, name]);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const asked = squash(name).length >= 2;
  const fresh = seenWeek !== null && seenWeek < currWeek;

  return (
    <section aria-labelledby="ask" className="mt-6 max-w-3xl">
      {watched.length > 0 && (
        <div className="mb-6">
          <h2 className="panel-title">지켜보는 브랜드</h2>
          {fresh && <p className="text-sm leading-6 text-probe">지난번에 본 뒤 {weekName(currWeek)} 답이 새로 들어왔습니다. <button type="button" className="tap link" onClick={() => markSeen(currWeek, brands ?? [])}>확인했어요</button></p>}
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {watched.map((w) => {
              const b = brands?.find((x) => x.key === w.key);
              return (
                <li key={w.key} className="flex flex-wrap items-center gap-x-3 py-1">
                  <span className="min-w-0 flex-1 py-2 leading-6">
                    {b?.page ? <Link href={`/brand/${w.key}`} className="link font-bold">{w.name}</Link> : <strong>{w.name}</strong>}{" "}
                    {b ? <span className={b.curr < b.prev ? "text-gone" : ""}>{spotText(b)}</span> : brands ? <span className="text-gone">두 주 모두 답에 없습니다.</span> : null}
                    {fresh && b && b.curr !== w.curr && <span className="block text-sm text-sub">지난번에 볼 때는 {w.curr}곳이었습니다.</span>}
                  </span>
                  <button type="button" onClick={() => toggleWatch(w, currWeek)} aria-label={`${w.name} 그만 보기`} className="tap px-2 text-sm text-sub hover:text-ink">빼기</button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => saveCalendar(watched.map((w) => w.name), currWeek)} className="tap link text-sm">매주 월요일 알림을 달력에 넣기</button>
        </div>
      )}

      <form role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <label id="ask" htmlFor="brand" className="block text-lg font-bold">우리 브랜드는 이번 주에도 AI 답에 있나요?</label>
        <input id="brand" type="search" enterKeyHint="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="브랜드나 제품 이름" autoComplete="off"
          className="mt-2 h-14 w-full rounded-md border border-sub bg-tray px-4 text-lg placeholder:text-sub" />
      </form>
      {!asked && (
        <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-sub">
          이번 주에 자리를 잃은 이름으로 해 보기
          {examples.map((x) => <button key={x.key} type="button" onClick={() => setName(x.name)} className="tap link">{x.name}</button>)}
        </p>
      )}
      {(asked || watched.length > 0) && <div className="mt-2"><LoadNote load={load} retry={retry} what="브랜드 자료를" /></div>}
      {asked && brands && (hits.length ? (
        <div aria-live="polite" className="mt-3">
          <ul className="divide-y divide-line border-y border-line">{hits.slice(0, 3).map((b) => <Result key={b.key} b={b} week={currWeek} />)}</ul>
          {hits.length > 3 && <p className="mt-2 text-sm leading-6 text-sub">비슷한 이름이 {hits.length - 3}개 더 있습니다. 이름을 더 길게 적어 보세요.</p>}
        </div>
      ) : (
        <div role="status" className="mt-3 rounded-md bg-tray p-4 leading-7">
          <p className="font-bold">“{name.trim()}” 이름은 두 주 답변 어디에도 순위로 나오지 않았습니다.</p>
          <p className="text-sm leading-6 text-sub">여기서는 12개 분야의 질문 71개만 잽니다. 한글과 영문 이름을 바꿔 적어 보거나, 아래에서 우리 분야의 질문을 찾아 지금 누가 추천받는지 보세요.</p>
        </div>
      ))}
      {daysBetween(currWeek, today) > 9 && <p className="mt-2 text-sm leading-6 text-gone" suppressHydrationWarning>새 측정 주를 아직 받지 못해 {weekName(currWeek)} 자료를 보여 드립니다.</p>}
    </section>
  );
}
