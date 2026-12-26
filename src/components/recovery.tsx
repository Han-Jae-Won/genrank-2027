"use client";

import { DOMAIN, PRIORITY } from "@/lib/labels";
import type { AutopsyCase, Citation } from "@/types/genrank";
import { useGenRankStore } from "@/stores/useGenRankStore";

const NONE: string[] = [];

export function Pages({ items, limit = 4 }: { items: Citation[]; limit?: number }) {
  const row = (c: Citation) => (
    <li key={c.url} className="py-1">
      <a href={c.url} target="_blank" rel="noreferrer nofollow" className="link block py-1 text-sm leading-6">{c.title}</a>
      <span className="block text-xs text-sub">{DOMAIN[c.type]}, {c.domain}</span>
    </li>
  );
  return (
    <>
      <ul>{items.slice(0, limit).map(row)}</ul>
      {items.length > limit && (
        <details><summary className="tap cursor-pointer text-sm text-sub">{items.length - limit}개 더 보기</summary><ul>{items.slice(limit).map(row)}</ul></details>
      )}
    </>
  );
}

export function Recovery({ item }: { item: Pick<AutopsyCase, "id" | "brand" | "recoveryChecklist" | "lostCitations" | "addedCitations"> }) {
  const checked = useGenRankStore((s) => s.checked[item.id]) ?? NONE, toggle = useGenRankStore((s) => s.toggleCheck);
  const steps = [
    ...item.recoveryChecklist.map((r) => ({ id: r.domainType as string, tag: PRIORITY[r.priority], name: `${DOMAIN[r.domainType]} ${r.lostCount}곳`, text: r.action })),
    ...(item.addedCitations.length ? [{ id: "added", tag: "나중", name: `새로 인용된 ${item.addedCitations.length}곳`, text: `이번 주 AI가 새로 읽은 글에 ${item.brand} 이야기가 있는지, 넣을 수 있는 곳인지 살펴보세요.` }] : []),
  ];
  return (
    <div className="space-y-8">
      <section>
        <h3 className="panel-title">복구 처방전</h3>
        <p className="mt-1 text-sm leading-6 text-sub">출처와 추천이 같은 주에 함께 사라졌다는 기록입니다. 출처가 원인이라는 증거는 아니니 확인할 순서로만 쓰세요.</p>
        {steps.length ? (
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {steps.map((s) => (
              <li key={s.id}>
                <label className="flex cursor-pointer gap-3 py-3">
                  <input type="checkbox" checked={checked.includes(s.id)} onChange={() => toggle(item.id, s.id)} className="mt-1 size-5 shrink-0 accent-probe" />
                  <span className={checked.includes(s.id) ? "text-sub line-through" : ""}>
                    <span className="block font-semibold"><span className="text-probe">{s.tag}</span> {s.name}</span>
                    <span className="block text-sm leading-6 text-sub">{s.text}</span>
                  </span>
                </label>
              </li>
            ))}
          </ol>
        ) : <p className="mt-3 text-sm leading-6">두 주의 인용 출처가 같습니다. 출처 말고 답변 문장이 어떻게 달라졌는지 보세요.</p>}
      </section>
      <section>
        <h3 className="panel-title">사라진 인용 출처 {item.lostCitations.length}곳</h3>
        <p className="mt-1 text-sm leading-6 text-sub">지난주 이 답변이 인용했고 이번 주에는 빠진 글입니다.</p>
        <div className="mt-2">{item.lostCitations.length ? <Pages items={item.lostCitations} /> : <p className="text-sm">없습니다.</p>}</div>
      </section>
      {item.addedCitations.length > 0 && (
        <section>
          <h3 className="panel-title">그 자리에 들어온 출처 {item.addedCitations.length}곳</h3>
          <div className="mt-2"><Pages items={item.addedCitations} limit={3} /></div>
        </section>
      )}
    </div>
  );
}
