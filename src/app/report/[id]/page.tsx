import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportActions } from "@/components/report-actions";
import { Sources } from "@/components/sources";
import { reportOf } from "@/lib/report";
import { allCases, caseById, editionOf, toCard } from "@/lib/snapshots";

export const dynamicParams = false;
export const generateStaticParams = async () => (await allCases()).map(({ id }) => ({ id }));

async function load(id: string) {
  const c = await caseById(id);
  if (!c) return null;
  const { cases, summary, checked } = await editionOf(c.currWeek);
  const same = cases.filter((x) => x.brandSlug === c.brandSlug && x.id !== c.id);
  return { c, r: reportOf([c, ...same].map((x) => toCard(x, summary?.comeback)), checked) };
}

export async function generateMetadata({ params }: PageProps<"/report/[id]">): Promise<Metadata> {
  const { id } = await params, r = (await load(id))?.r;
  return r ? { title: r.title, description: `판정: ${r.verdict}. ${r.reasons[0]}`, robots: { index: false }, openGraph: { title: r.title, description: `판정: ${r.verdict}. ${r.reasons[0]}`, images: [`/card/${id}`] } } : {};
}

function List({ title, items }: { title: string; items: string[] }) {
  return items.length ? (
    <section className="mt-6">
      <h2 className="font-bold">{title}</h2>
      <ul className="mt-1 list-disc space-y-1 pl-5 leading-7">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </section>
  ) : null;
}

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params, got = await load(id);
  if (!got) notFound();
  const { c, r } = got;
  return (
    <div className="mx-auto mt-4 max-w-3xl">
      <Link href={`/autopsy/${id}`} className="tap text-sm text-sub hover:text-ink print:hidden">← 사건으로 돌아가기</Link>
      <div className="mt-2"><ReportActions report={r} /></div>
      <Sources className="mt-2 print:hidden" question={c.topicId} brand={{ slug: c.brandSlug, name: c.brand }} category={{ key: c.categoryKey, name: c.category }} />
      <article className="paper mt-6 rounded-md p-6 sm:p-10 print:mt-0 print:p-0">
        <h1 className="text-2xl font-bold leading-tight">{r.title}</h1>
        <p className="mt-4 text-lg font-bold">판정: {r.verdict}</p>
        <p className="mt-1 leading-7">{r.reasons.join(" ")}</p>
        <List title="무슨 일이 있었나" items={r.events} />
        <List title="첫 사건의 증거" items={r.evidence} />
        <List title="할 일" items={r.todo} />
        <p className="mt-8 border-t border-current/20 pt-3 text-sm leading-6">{r.source} 판정은 이 사이트의 규칙으로 계산한 참고용이며, 출처가 순위의 원인이라는 뜻이 아닙니다.</p>
      </article>
    </div>
  );
}
