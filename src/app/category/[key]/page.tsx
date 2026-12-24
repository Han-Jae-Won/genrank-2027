import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseList } from "@/components/case-list";
import { Sources } from "@/components/sources";
import { brandPages, index, latestCards } from "@/lib/snapshots";
import { weekName } from "@/lib/week";
import type { BrandPage } from "@/types/genrank";

export const dynamicParams = false;
export const generateStaticParams = async () => [...new Set((await index()).questions.map((q) => q.categoryKey))].map((key) => ({ key }));

async function load(key: string) {
  const [{ questions, weeks }, pages, cards] = await Promise.all([index(), brandPages(), latestCards()]);
  const mine = questions.filter((q) => q.categoryKey === key);
  if (!mine.length) return null;
  const brands = pages.filter((b) => b.categories[0] === key);
  const by = (sign: number) => brands.filter((b) => (b.curr - b.prev) * sign > 0).sort((a, b) => (b.curr - b.prev - a.curr + a.prev) * sign).slice(0, 6);
  return { name: mine[0].category, questions: mine, weeks, down: by(-1), up: by(1), cases: cards.filter((c) => c.categoryKey === key) };
}

export async function generateMetadata({ params }: PageProps<"/category/[key]">): Promise<Metadata> {
  const { key } = await params, c = await load(key);
  if (!c) return {};
  const title = `${c.name}: 이번 주 AI 답에서 밀려난 브랜드`;
  const description = `${weekName(c.weeks.at(-1)!)} 기준. ${c.down.length ? `${c.down.slice(0, 3).map((b) => b.name).join(", ")} 등이 줄었습니다. ` : ""}질문 ${c.questions.length}개의 답을 앞주와 견줍니다. 출처: GenRank.com`;
  return { title, description, alternates: { canonical: `/category/${key}` }, openGraph: { title, description, images: [`/card/category/${key}`] } };
}

function Movers({ title, items, empty }: { title: string; items: BrandPage[]; empty: string }) {
  return (
    <section>
      <h2 className="text-xl font-bold">{title}</h2>
      {items.length ? (
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {items.map((b) => <li key={b.key} className="flex flex-wrap items-center justify-between gap-x-4"><Link href={`/brand/${b.key}`} className="tap link min-w-0 py-2 leading-6">{b.name}</Link><span className="flex items-center gap-x-4 text-sm tabular-nums"><span className={b.curr < b.prev ? "text-gone" : "text-new"}>답 {b.prev}곳 → {b.curr}곳</span><Sources brand={b} /></span></li>)}
        </ul>
      ) : <p className="mt-2 leading-7 text-sub">{empty}</p>}
    </section>
  );
}

export default async function CategoryScreen({ params }: PageProps<"/category/[key]">) {
  const { key } = await params, c = await load(key);
  if (!c) notFound();
  return (
    <article className="mx-auto max-w-5xl pt-6">
      <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-4xl">{c.name}</h1>
      <p className="mt-3 leading-7">{weekName(c.weeks.at(-2)!)}과 {weekName(c.weeks.at(-1)!)} 사이에 AI 답에서 줄어든 브랜드와 늘어난 브랜드입니다.</p>
      <p className="text-sm leading-6 text-sub">측정 주: {c.weeks.at(-2)} → {c.weeks.at(-1)}. 질문 하나에 AI 하나가 한 답을 한 곳으로 셉니다.</p>
      <Sources category={{ key, name: c.name }} />
      <div className="mt-6 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <Movers title="줄어든 브랜드" items={c.down} empty="이번 주에 줄어든 브랜드가 없습니다." />
        <Movers title="늘어난 브랜드" items={c.up} empty="이번 주에 늘어난 브랜드가 없습니다." />
      </div>
      <section className="mt-10">
        <h2 className="text-xl font-bold">재는 질문 {c.questions.length}개</h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">{c.questions.map((q) => <li key={q.slug} className="flex flex-wrap items-center justify-between gap-x-4"><Link href={`/question/${q.slug}`} className="tap link min-w-0 py-2 leading-6">{q.text}</Link><Sources question={q.slug} /></li>)}</ul>
      </section>
      <CaseList title="이 분야의 사건" cases={c.cases} />
    </article>
  );
}
