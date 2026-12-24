import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseList } from "@/components/case-list";
import { Sources } from "@/components/sources";
import { spotText } from "@/lib/labels";
import { brandPages, index, latestCards } from "@/lib/snapshots";
import { weekName } from "@/lib/week";
import type { BrandSpot, Rank } from "@/types/genrank";

export const dynamicParams = false;
export const generateStaticParams = async () => (await brandPages()).map(({ key }) => ({ key }));
const find = async (key: string) => (await brandPages()).find((b) => b.key === key);

export async function generateMetadata({ params }: PageProps<"/brand/[key]">): Promise<Metadata> {
  const { key } = await params, b = await find(key);
  if (!b) return {};
  const { weeks } = await index();
  const title = `${b.name}, 이번 주 AI 답 ${b.curr}곳에 있습니다`;
  const description = `${weekName(weeks.at(-1)!)} 기준. ${spotText(b)} 어느 질문의 어느 AI에서 빠지고 남았는지 봅니다. 출처: GenRank.com`;
  return { title, description, alternates: { canonical: `/brand/${key}` }, openGraph: { title, description, images: [`/card/brand/${key}`] } };
}

const cell = (r: Rank | undefined) => (typeof r === "number" ? `${r}위` : r === null ? "없음" : "순위 없음");

function Spots({ title, note, items, weeks }: { title: string; note?: string; items: BrandSpot[]; weeks: string[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{title} {items.length}곳</h2>
      {note && <p className="mt-1 text-sm leading-6 text-sub">{note}</p>}
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {items.map((s) => (
          <li key={s.topicId + s.ai} className="flex flex-wrap items-center gap-x-6 py-1">
            <div className="min-w-0 flex-1 basis-64 py-1.5">
              <Link href={`/question/${s.topicId}`} className="link leading-7">{s.question}</Link>
              <p className="text-sm text-sub">{s.ai}</p>
            </div>
            <p className="text-sm tabular-nums"><span className="text-sub">{weekName(weeks.at(-2)!)} {cell(s.ranks.at(-2))}</span> → <strong className={s.ranks.at(-1) === null ? "text-gone" : ""}>{cell(s.ranks.at(-1))}</strong></p>
            <Sources question={s.topicId} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function BrandScreen({ params }: PageProps<"/brand/[key]">) {
  const { key } = await params, b = await find(key);
  if (!b) notFound();
  const [{ weeks, questions }, cards] = await Promise.all([index(), latestCards()]);
  const was = (s: BrandSpot) => typeof s.ranks.at(-2) === "number", is = (s: BrandSpot) => typeof s.ranks.at(-1) === "number";
  const names = new Map(questions.map((q) => [q.categoryKey, q.category]));
  return (
    <article className="mx-auto max-w-4xl pt-6">
      <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{b.name}</h1>
      <p className={`mt-3 text-lg leading-8 ${b.curr < b.prev ? "text-gone" : ""}`}>{spotText(b)}</p>
      <p className="text-sm leading-6 text-sub">측정 주: {weeks.at(-2)} → {weeks.at(-1)}. 질문 하나에 AI 하나가 한 답을 한 곳으로 셉니다.</p>
      <Sources brand={b} category={{ key: b.categories[0], name: names.get(b.categories[0]) ?? "" }} />
      <Spots title="이번 주에 빠진 답" items={b.spots.filter((s) => was(s) && s.ranks.at(-1) === null)} weeks={weeks} />
      <Spots title="새로 들어간 답" items={b.spots.filter((s) => s.ranks.at(-2) === null && is(s))} weeks={weeks} />
      <Spots title="두 주 모두 있는 답" items={b.spots.filter((s) => was(s) && is(s))} weeks={weeks} />
      <Spots title="견줄 수 없는 답" note="답이 한 주만 있거나, 순위에는 없지만 글에 이름이나 같은 회사의 다른 제품이 남아 있습니다." items={b.spots.filter((s) => s.ranks.slice(-2).includes("unsure"))} weeks={weeks} />
      <CaseList title="이 브랜드의 부검 기록" cases={cards.filter((c) => c.brandSlug === b.slug)} />
      <p className="mt-10"><Link href="/" className="tap link">다른 브랜드 찾기</Link></p>
    </article>
  );
}
