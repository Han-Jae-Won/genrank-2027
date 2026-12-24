import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RankDecayChart } from "@/components/charts";
import { CaseTitle } from "@/components/dashboard";
import { DiffView } from "@/components/diff-view";
import { Recovery, RivalNote } from "@/components/recovery";
import { Share } from "@/components/share";
import { Sources } from "@/components/sources";
import { Swap } from "@/components/swap";
import { caseBrandKey } from "@/lib/brand-link";
import { moveText, rankText } from "@/lib/labels";
import { allCases, brandPages, caseById, editionOf, index, toCard } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

export const dynamicParams = false;
export const generateStaticParams = async () => (await allCases()).map(({ id }) => ({ id }));

export async function generateMetadata({ params }: PageProps<"/autopsy/[id]">): Promise<Metadata> {
  const c = await caseById((await params).id);
  if (!c) return {};
  const title = `${c.brand} ${moveText(c)}: ${c.question}`;
  const description = `${c.ai}의 ${weekName(c.prevWeek)}과 ${weekName(c.currWeek)} 답변을 맞대어 봤습니다. 사라진 인용 출처 ${c.lostCitations.length}곳. 출처: GenRank.com`;
  return { title, description, alternates: { canonical: `/autopsy/${c.id}` }, openGraph: { title, description, images: [`/card/${c.id}`] } };
}

export default async function AutopsyPage({ params }: PageProps<"/autopsy/[id]">) {
  const c = await caseById((await params).id);
  if (!c) notFound();
  const { summary, checked } = await editionOf(c.currWeek), card = toCard(c, summary?.comeback);
  const { questions, weeks } = await index(), latest = weeks.at(-1) === c.currWeek;
  const answer = latest ? questions.find((q) => q.slug === c.topicId)?.answers.find((a) => a.ai === c.ai) : undefined;
  const brandKey = caseBrandKey(c), hasBrand = (await brandPages()).some((b) => b.key === brandKey);
  const main = c.witnesses.find((w) => w.ai === c.ai);
  const others = (await allCases()).filter((x) => x.id !== c.id && x.currWeek === c.currWeek && (x.categoryKey === c.categoryKey)).slice(0, 5);
  return (
    <article className="mt-4">
      <Link href="/" className="tap text-sm text-sub hover:text-ink">← 사건 목록</Link>
      <div className="mt-2 max-w-3xl"><CaseTitle c={card} as="h1" /></div>
      {c.later && (
        <p className="mt-4 max-w-3xl rounded-md bg-tray p-4 leading-7">
          <strong>재부검:</strong> {weekName(c.later.week)} 답변에서는 {c.later.rank === null ? "아직 돌아오지 않았습니다." : `${c.later.rank}위로 나옵니다.`}
        </p>
      )}
      <p className="mt-3 text-sm text-sub">측정 주: {c.prevWeek} → {c.currWeek}. 출처: GenRank.com</p>
      <Sources question={c.topicId} brand={{ slug: c.brandSlug, name: c.brand }} category={{ key: c.categoryKey, name: c.category }} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href={`/report/${c.id}`} className="tap rounded-md bg-probe px-5 font-semibold text-ground">월요일 보고 한 장</Link>
        <Share id={c.id} title={`${c.brand} ${moveText(c)}: “${c.question}”`} />
      </div>

      <div className="mt-10 grid gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-12">
          {answer && (
            <section>
              <h2 className="panel-title">{c.ai}의 1~5위</h2>
              <div className="mt-2"><Swap answer={answer} prevWeek={c.prevWeek} currWeek={c.currWeek} mark={c.brandSlug} /></div>
            </section>
          )}
          <section>
            <h2 className="panel-title">주별 기록</h2>
            {main && <><p className="mt-1 text-sm text-sub">{c.ai}의 순위. 답에 없던 주는 선이 끊깁니다.</p><RankDecayChart weeks={c.weeks} ranks={main.ranks} ai={c.ai} /></>}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[22rem] text-left text-sm">
                <caption className="mb-2 text-left text-sub">같은 질문에서 이 브랜드를 말한 AI</caption>
                <thead><tr className="border-b border-line text-sub"><th className="py-2 pr-3 font-medium">AI</th>{c.weeks.map((w) => <th key={w} className="py-2 pr-3 font-medium">{weekName(w)}</th>)}</tr></thead>
                <tbody>
                  {c.witnesses.map((w) => (
                    <tr key={w.ai} className="border-b border-line">
                      <th className="py-2.5 pr-3 font-medium">{w.ai}</th>
                      {w.ranks.map((r, i) => <td key={i} className={`py-2.5 pr-3 ${r === null ? "text-gone" : r === "unsure" ? "text-sub" : ""}`}>{r === "unsure" ? "견줄 수 없음" : r === null ? "없음" : rankText(r)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {c.rival && (
            <section>
              <h2 className="panel-title">자리를 가져간 브랜드</h2>
              <RivalNote rival={c.rival} className="mt-3" />
            </section>
          )}
          <section>
            <h2 className="panel-title">답변 원문</h2>
            <p className="mb-2 mt-1 text-sm leading-6 text-sub">같은 질문에 {c.ai}가 두 주에 한 답 전체입니다. 굵은 글씨 같은 서식만 뺐습니다.</p>
            <DiffView before={c.prevText} after={c.currText} prevWeek={c.prevWeek} currWeek={c.currWeek} />
          </section>
        </div>
        <aside className="min-w-0 space-y-8">
          <Recovery item={card} checkedOn={checked} />
          <section>
            <h3 className="panel-title">이어 보기</h3>
            <ul className="mt-1 text-sm">
              {hasBrand && <li><Link className="tap link" href={`/brand/${brandKey}`}>{c.brand} 이름이 나온 답 전체</Link></li>}
              <li><Link className="tap link" href={`/question/${c.topicId}`}>이 질문에 다른 AI가 한 답</Link></li>
              <li><Link className="tap link" href={`/category/${c.categoryKey}`}>{c.category}에서 줄고 는 브랜드</Link></li>
            </ul>
          </section>
        </aside>
      </div>
      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="panel-title">{c.category}의 다른 사건</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {others.map((o) => <li key={o.id}><Link href={`/autopsy/${o.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2 hover:bg-tray"><span className="font-semibold">{o.brand}</span><span className="text-sm text-gone">{moveText(o)}</span><span className="w-full text-sm text-sub">{o.question}</span></Link></li>)}
          </ul>
        </section>
      )}
    </article>
  );
}
