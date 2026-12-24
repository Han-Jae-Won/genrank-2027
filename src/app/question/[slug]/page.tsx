import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseList } from "@/components/case-list";
import { Sources } from "@/components/sources";
import { Swap } from "@/components/swap";
import { index, latestCards } from "@/lib/snapshots";
import { weekName } from "@/lib/week";
import type { QuestionPage } from "@/types/genrank";

export const dynamicParams = false;
export const generateStaticParams = async () => (await index()).questions.map(({ slug }) => ({ slug }));

const turnover = (q: QuestionPage) => {
  const pairs = q.answers.filter((a) => a.comparable), top = pairs.flatMap((a) => a.prev.filter((b) => b.rank <= 5));
  return { gone: top.filter((b) => b.only).length, all: top.length };
};

export async function generateMetadata({ params }: PageProps<"/question/[slug]">): Promise<Metadata> {
  const { slug } = await params, { questions, weeks } = await index(), q = questions.find((x) => x.slug === slug);
  if (!q) return {};
  const t = turnover(q), title = `“${q.text}” AI 답이 한 주 사이에 바뀐 것`;
  const description = `${weekName(weeks.at(-2)!)}에 1~5위였던 ${t.all}자리 중 ${t.gone}자리가 ${weekName(weeks.at(-1)!)} 답에서 사라졌습니다. AI ${q.answers.length}곳의 추천을 나란히 봅니다. 출처: GenRank.com`;
  return { title, description, alternates: { canonical: `/question/${slug}` }, openGraph: { title, description, images: [`/card/question/${slug}`] } };
}

export default async function QuestionScreen({ params }: PageProps<"/question/[slug]">) {
  const { slug } = await params;
  const [{ questions, weeks }, cards] = await Promise.all([index(), latestCards()]);
  const q = questions.find((x) => x.slug === slug);
  if (!q) notFound();
  const t = turnover(q);
  return (
    <article className="mx-auto max-w-5xl pt-6">
      <Link href={`/category/${q.categoryKey}`} className="tap text-sm text-sub hover:text-ink">{q.category}</Link>
      <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-4xl">“{q.text}”</h1>
      <p className="mt-3 text-lg leading-8">지난주 1~5위 {t.all}자리 중 <strong className="text-gone">{t.gone}자리</strong>가 이번 주 답에서 사라졌습니다.</p>
      <p className="text-sm leading-6 text-sub">측정 주: {weeks.at(-2)} → {weeks.at(-1)}. 줄을 그은 이름은 이번 주 답에 없는 이름입니다.</p>
      <Sources question={q.slug} category={{ key: q.categoryKey, name: q.category }} />
      <div className="mt-6 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        {q.answers.map((a) => (
          <section key={a.ai}>
            <h2 className="mb-2 font-bold">{a.ai}</h2>
            <Swap answer={a} prevWeek={weeks.at(-2)!} currWeek={weeks.at(-1)!} />
            {!a.comparable && <p className="mt-2 text-sm leading-6 text-sub">브랜드를 3곳도 꼽지 않은 답이 있어 사건으로는 세지 않습니다.</p>}
          </section>
        ))}
      </div>
      <CaseList title="이 질문의 사건" cases={cards.filter((c) => c.topicId === q.slug)} />
    </article>
  );
}
