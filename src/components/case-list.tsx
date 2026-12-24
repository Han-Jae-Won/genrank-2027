import Link from "next/link";
import { CALL, moveText } from "@/lib/labels";
import type { CaseCard } from "@/types/genrank";

/** 브랜드, 질문, 분야 화면에 딸린 사건 목록 */
export function CaseList({ cases, title }: { cases: CaseCard[]; title: string }) {
  if (!cases.length) return null;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {cases.map((c) => (
          <li key={c.id}>
            <Link href={`/autopsy/${c.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 px-2 py-3 hover:bg-tray">
              <span className="font-semibold">{c.brand}</span><span className="text-sm text-gone">{moveText(c)}</span>
              <span className="w-full text-sm leading-6 text-sub">{c.question} {c.ai}, {CALL[c.verdict.call]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
