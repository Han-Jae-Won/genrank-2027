"use client";

import { DOMAIN, PAGE, PRIORITY } from "@/lib/labels";
import { lostPages, rivalOnly, stepsOf } from "@/lib/prescribe";
import type { CaseCard, Citation, Rival } from "@/types/genrank";
import { useGenRankStore } from "@/stores/useGenRankStore";

const NONE: string[] = [];

/** 이름이 나오는지는 열린 글에서만, 볼 브랜드를 알 때만 적는다. */
function stateText({ check }: Citation, brands: { slug: string; name: string }[]) {
  if (!check) return "";
  const named = check.state === "alive" ? brands.filter((b) => b.slug in check.named).map((b) => `${b.name} ${check.named[b.slug] ? "있음" : "없음"}`) : [];
  return [PAGE[check.state], ...named].join(", ");
}

export function RivalNote({ rival, className = "" }: { rival: Rival; className?: string }) {
  return (
    <figure className={`border-l-2 border-new pl-4 ${className}`}>
      <figcaption className="text-sm text-sub">이번 주 답변에서 <strong className="text-ink">{rival.name}</strong> 이야기가 나온 대목</figcaption>
      <blockquote className="mt-1 whitespace-pre-line leading-7">{rival.excerpt}</blockquote>
    </figure>
  );
}

export function Pages({ items, limit = 4, brands = [] }: { items: Citation[]; limit?: number; brands?: { slug: string; name: string }[] }) {
  const row = (c: Citation) => (
    <li key={c.url} className="py-1">
      <a href={c.url} target="_blank" rel="noreferrer nofollow" className="link block py-1 text-sm leading-6">{c.title}</a>
      <span className="block text-xs text-sub">{DOMAIN[c.type]}, {c.domain}</span>
      {c.check && <span className={`block text-xs font-semibold ${c.check.state === "gone" ? "text-gone" : c.check.state === "alive" ? "text-new" : "text-sub"}`}>{stateText(c, brands)}</span>}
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

const RANK = { gone: 0, alive: 1, unknown: 2 };
const byState = (a: Citation, b: Citation) => (a.check ? RANK[a.check.state] : 3) - (b.check ? RANK[b.check.state] : 3);

export function Recovery({ item, checkedOn }: { item: CaseCard; checkedOn: string | null }) {
  const checked = useGenRankStore((s) => s.checked[item.id]) ?? NONE, toggle = useGenRankStore((s) => s.toggleCheck);
  const steps = stepsOf(item), { gone, named, unnamed, unknown } = lostPages(item), only = rivalOnly(item).length;
  const us = { slug: item.brandSlug, name: item.brand };
  return (
    <div className="space-y-8">
      <section>
        <h3 className="panel-title">복구 처방전</h3>
        {steps.length ? (
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {steps.map((s) => (
              <li key={s.id}>
                <label className="flex cursor-pointer gap-3 py-3">
                  <input type="checkbox" checked={checked.includes(s.id)} onChange={() => toggle(item.id, s.id)} className="mt-1 size-5 shrink-0 accent-probe" />
                  <span className={checked.includes(s.id) ? "text-sub line-through" : ""}>
                    <span className="block font-semibold"><span className="text-probe">{PRIORITY[s.priority]}</span> {s.name}</span>
                    <span className="block text-sm leading-6 text-sub">{s.text}</span>
                  </span>
                </label>
              </li>
            ))}
          </ol>
        ) : <p className="mt-3 text-sm leading-6">두 주의 인용 출처가 같습니다. 출처 말고 답변 문장이 어떻게 달라졌는지 보세요.</p>}
        <p className="mt-3 text-sm leading-6 text-sub">출처와 추천이 같은 주에 달라졌다는 기록이고, 출처가 원인이라는 증거는 아닙니다. 확인할 순서로만 쓰세요.</p>
      </section>
      <section>
        <h3 className="panel-title">사라진 인용 출처 {item.lostCitations.length}곳</h3>
        <p className="mt-1 text-sm leading-6 text-sub">
          지난주 이 답변이 인용했고 이번 주에는 빠진 글입니다.
          {checkedOn && item.lostCitations.length > 0 && ` ${checkedOn}에 열어 보니 열림 ${named.length + unnamed.length}곳, 지워짐 ${gone.length}곳, 확인 불가 ${unknown.length}곳입니다.`}
        </p>
        <div className="mt-2">{item.lostCitations.length ? <Pages items={[...item.lostCitations].sort(byState)} brands={[us]} /> : <p className="text-sm">없습니다.</p>}</div>
      </section>
      {item.addedCitations.length > 0 && (
        <section>
          <h3 className="panel-title">그 자리에 들어온 출처 {item.addedCitations.length}곳</h3>
          {item.rival && only > 0 && <p className="mt-1 text-sm leading-6 text-sub">{only}곳에는 {item.rival.name}만 나오고 {item.brand} 이름은 없습니다.</p>}
          <div className="mt-2"><Pages items={[...item.addedCitations].sort(byState)} limit={3} brands={item.rival ? [item.rival, us] : [us]} /></div>
        </section>
      )}
    </div>
  );
}
