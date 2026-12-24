"use client";

import Link from "next/link";
import { useState } from "react";
import { moveText } from "@/lib/labels";
import { squash } from "@/lib/text";
import { daysBetween, weekName } from "@/lib/week";
import type { CaseCard } from "@/types/genrank";
import { useGenRankStore } from "@/stores/useGenRankStore";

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

export function Watch({ cases, measured, currWeek }: { cases: CaseCard[]; measured: string[]; currWeek: string }) {
  const watched = useGenRankStore((s) => s.watched), toggle = useGenRankStore((s) => s.toggleWatch);
  const [name, setName] = useState("");
  const same = (a: string, b: string) => { const x = squash(a), y = squash(b); return y.length > 0 && x.includes(y); };
  const [now] = useState(() => new Date().toISOString().slice(0, 10));
  const old = daysBetween(currWeek, now) > 9;

  return (
    <section aria-labelledby="watch" className="border-y border-line py-4">
      <form className="flex flex-wrap items-center gap-x-3 gap-y-2" onSubmit={(e) => {
        e.preventDefault();
        const v = name.trim();
        if (squash(v).length > 1 && !watched.includes(v)) toggle(v);
        setName("");
      }}>
        <label id="watch" htmlFor="brand" className="w-full font-semibold sm:w-auto">우리 브랜드는 무사한가요?</label>
        <input id="brand" list="measured" value={name} onChange={(e) => setName(e.target.value)} placeholder="브랜드 이름" autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-md border border-line bg-tray px-3 text-base placeholder:text-sub sm:max-w-72" />
        <datalist id="measured">{name.length > 0 && measured.filter((m) => same(m, name)).slice(0, 20).map((m) => <option key={m} value={m} />)}</datalist>
        <button type="submit" className="tap rounded-md bg-probe px-4 font-semibold text-ground">지켜보기</button>
        {watched.length > 0 && <button type="button" onClick={() => saveCalendar(watched, currWeek)} className="tap link text-sm">매주 월요일 알림을 달력에 넣기</button>}
      </form>
      {watched.length > 0 && (
        <ul className="mt-3 divide-y divide-line">
          {watched.map((w) => {
            const hits = cases.filter((c) => same(c.brand, w));
            return (
              <li key={w} className="flex flex-wrap items-center gap-x-3">
                <strong>{w}</strong>
                {hits.length ? hits.slice(0, 3).map((c) => <Link key={c.id} href={`/autopsy/${c.id}`} className="tap link text-sm">{c.question} {moveText(c)}</Link>)
                  : <span className="text-sm text-sub">{measured.some((m) => same(m, w)) ? `${weekName(currWeek)}에는 큰 변화가 없습니다.` : "여기서 재는 질문의 답변에는 두 주 모두 나오지 않았습니다."}</span>}
                <button type="button" onClick={() => toggle(w)} aria-label={`${w} 그만 보기`} className="tap ml-auto px-2 text-sm text-sub hover:text-ink">빼기</button>
              </li>
            );
          })}
        </ul>
      )}
      {old && <p className="mt-2 text-sm text-gone" suppressHydrationWarning>새 측정 주를 아직 받지 못해 {weekName(currWeek)} 자료를 보여 드립니다.</p>}
    </section>
  );
}
