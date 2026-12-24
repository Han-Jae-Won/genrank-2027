"use client";

import { useMemo } from "react";
import { diffWords, type Piece } from "@/lib/diff";
import { weekName } from "@/lib/week";
import { useGenRankStore } from "@/stores/useGenRankStore";

function Text({ pieces, hide }: { pieces: Piece[]; hide?: Piece["kind"] }) {
  return (
    <p className="whitespace-pre-wrap text-[15px] leading-7">
      {pieces.filter((p) => p.kind !== hide).map((p, i) =>
        p.kind === "gone" ? <del key={i} className="bg-gone-bg text-gone decoration-gone/70">{p.text}</del>
          : p.kind === "new" ? <ins key={i} className="bg-new-bg text-new no-underline">{p.text}</ins>
            : <span key={i}>{p.text}</span>)}
    </p>
  );
}

export function DiffView({ before, after, prevWeek, currWeek }: { before: string; after: string; prevWeek: string; currWeek: string }) {
  const mode = useGenRankStore((s) => s.diffViewMode), setMode = useGenRankStore((s) => s.setDiffViewMode);
  const { pieces, kept } = useMemo(() => diffWords(before, after), [before, after]);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-sm text-sub">
          <span className="bg-gone-bg px-1 text-gone line-through">지난주에만 있던 말</span>{" "}
          <span className="bg-new-bg px-1 text-new">이번 주에 새로 온 말</span>
        </p>
        <div role="group" aria-label="비교 방식" className="flex">
          {([["inline", "한 줄로 이어 보기"], ["side-by-side", "나란히 보기"]] as const).map(([value, name]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
              className="tap px-3 text-sm text-sub aria-pressed:font-semibold aria-pressed:text-probe aria-pressed:underline aria-pressed:underline-offset-8">{name}</button>
          ))}
        </div>
      </div>
      {mode === "inline" ? <div className="mt-2 rounded-md bg-tray p-4"><Text pieces={pieces} /></div> : (
        <div className="mt-2 grid gap-px overflow-hidden rounded-md bg-line md:grid-cols-2">
          <div className="bg-tray p-4"><p className="mb-2 text-sm font-semibold text-sub">{weekName(prevWeek)}</p><Text pieces={pieces} hide="new" /></div>
          <div className="bg-tray p-4"><p className="mb-2 text-sm font-semibold text-sub">{weekName(currWeek)}</p><Text pieces={pieces} hide="gone" /></div>
        </div>
      )}
      <p className="mt-2 text-sm text-sub">
        지난주 글자의 {Math.round(kept * 100)}%가 이번 주 답에도 그대로 있습니다.
        {kept < 0.25 && " AI가 답을 거의 새로 썼다는 뜻이라, 낱말 하나하나보다 어떤 브랜드가 남았는지를 보세요."}
      </p>
    </div>
  );
}
