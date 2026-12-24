import Link from "next/link";
import { Dashboard } from "@/components/dashboard";
import { Lookup } from "@/components/lookup";
import { Sources } from "@/components/sources";
import { Swap } from "@/components/swap";
import { caseBrandKey } from "@/lib/brand-link";
import { findingOf } from "@/lib/finding";
import { MIN_PAST } from "@/lib/prescribe";
import { index, latestCards, latestEdition, toRow } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const n = (x: number) => x.toLocaleString("ko-KR");

export default async function Home() {
  const [{ summary: s, checked }, cards, { questions }] = await Promise.all([latestEdition(), latestCards(), index()]);
  if (!s || !cards.length) {
    return (
      <>
        <h1 className="mt-8 max-w-4xl text-3xl font-extrabold leading-tight sm:text-4xl">지난주까지 AI가 추천하던 브랜드, 이번 주엔 왜 없을까?</h1>
        <p className="mt-10 rounded-md bg-tray p-6 leading-7">아직 견줄 두 주의 자료가 없습니다. 매주 월요일 낮 12시에 새 측정 주를 받습니다.</p>
      </>
    );
  }
  const f = findingOf(cards), [alone, , backed] = s.comeback;
  const top = cards.find((c) => c.currRank === null) ?? cards[0];
  const answer = questions.find((q) => q.slug === top.topicId)?.answers.find((a) => a.ai === top.ai);
  const examples = [...new Map(cards.filter((c) => c.currRank === null && c.brand.length < 16).map((c) => [caseBrandKey(c), c.brand])).entries()].slice(0, 3).map(([key, name]) => ({ key, name }));
  const categories = [...new Map(questions.map((q) => [q.categoryKey, q.category])).entries()];

  return (
    <>
      <div className="grid gap-x-16 gap-y-10 pt-6 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
        <div>
          <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-4xl">지난주까지 AI가 추천하던 브랜드, <span className="text-gone sm:block">이번 주엔 {n(s.vanished)}자리가 사라졌습니다</span></h1>
          <p className="mt-3 leading-7 text-sub">월요일 주간 보고 전에, 우리 브랜드가 빠진 AI 답변을 찾아 고칠 일인지 기다릴 일인지 가리세요.</p>
          <Lookup currWeek={s.currWeek} examples={examples} />
        </div>
        {answer && (
          <section aria-labelledby="top" className="min-w-0">
            <p className="text-sm text-sub">{top.ai}에게 두 주 연속 물었습니다</p>
            <h2 id="top" className="mt-1 text-xl font-bold leading-snug"><Link href={`/question/${top.topicId}`} className="hover:underline">“{top.question}”</Link></h2>
            <div className="mt-3"><Swap answer={answer} prevWeek={s.prevWeek} currWeek={s.currWeek} mark={top.brandSlug} /></div>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <Sources question={top.topicId} brand={{ slug: top.brandSlug, name: top.brand }} category={{ key: top.categoryKey, name: top.category }} />
              <Link href={`/autopsy/${top.id}`} className="tap link font-semibold">{top.brand} 부검 기록</Link>
            </div>
          </section>
        )}
      </div>

      <section aria-labelledby="found" className="mt-12">
        <h2 id="found" className="text-xl font-bold sm:text-2xl">이번 주에 알아낸 것</h2>
        <dl className="mt-3 divide-y divide-line border-y border-line">
          {f && (
            <div className="gap-x-8 py-4 lg:grid lg:grid-cols-[24rem_minmax(0,1fr)]">
              <dt className="text-lg font-bold leading-7">AI가 인용을 멈춘 글 {n(f.alive + f.gone)}곳 중 {n(f.alive)}곳은 그대로 살아 있었습니다</dt>
              <dd className="mt-1 leading-7 text-sub">{n(f.named)}곳에는 사라진 브랜드의 이름도 남아 있고, 지워진 글은 {n(f.gone)}곳입니다. 사건 {cards.length}건에서 빠진 글 {n(f.pages)}곳을 {checked}에 확인했고, 접속을 막거나 내용을 읽을 수 없는 {n(f.unknown)}곳은 셈에서 뺐습니다. 어느 글인지는 사건마다 적혀 있습니다.</dd>
            </div>
          )}
          <div className="gap-x-8 py-4 lg:grid lg:grid-cols-[24rem_minmax(0,1fr)]">
            <dt className="text-lg font-bold leading-7">1~5위 자리의 {pct(s.vanished, s.topSpots)}%가 한 주 만에 사라졌습니다</dt>
            <dd className="mt-1 leading-7 text-sub">{weekName(s.prevWeek)}의 {n(s.topSpots)}자리 중 {n(s.vanished)}자리입니다. 같은 질문에 같은 AI가 한 답끼리만 견줬고, 같은 회사의 다른 제품이 남아 있으면 세지 않았습니다.</dd>
          </div>
          {alone.gone >= MIN_PAST && backed.gone >= MIN_PAST && (
            <div className="gap-x-8 py-4 lg:grid lg:grid-cols-[24rem_minmax(0,1fr)]">
              <dt className="text-lg font-bold leading-7">다른 AI 두 곳이 아직 추천하면 {pct(backed.back, backed.gone)}%가 돌아왔습니다</dt>
              <dd className="mt-1 leading-7 text-sub">그 앞주에 사라졌던 자리를 이번 주에 다시 봤습니다. 다른 AI 두 곳 이상이 추천하던 브랜드는 {n(backed.gone)}자리 중 {n(backed.back)}자리, 아무도 추천하지 않던 브랜드는 {n(alone.gone)}자리 중 {n(alone.back)}자리({pct(alone.back, alone.gone)}%)가 돌아왔습니다.</dd>
            </div>
          )}
        </dl>
        <p className="mt-2 text-sm leading-6 text-sub">측정 주: {s.prevWeek} → {s.currWeek}. 질문 {s.questions}개, 답변 {n(s.answers)}쌍. 출처: <a className="link" href="https://www.genrank.com/ko-kr">GenRank.com</a></p>
      </section>

      <section aria-labelledby="cases" className="mt-12">
        <h2 id="cases" className="text-xl font-bold sm:text-2xl">이번 주 사건</h2>
        <p className="mt-1 text-sm leading-6 text-sub">{weekName(s.prevWeek)} → {weekName(s.currWeek)}. {n(s.found)}건 중 뚜렷한 {cards.length}건을 싣습니다.</p>
        <Dashboard rows={cards.map(toRow)} first={cards[0]} checkedOn={checked} />
      </section>

      <nav aria-labelledby="fields" className="mt-12">
        <h2 id="fields" className="text-xl font-bold sm:text-2xl">분야로 찾기</h2>
        <ul className="mt-2 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map(([key, name]) => <li key={key} className="border-b border-line"><Link href={`/category/${key}`} className="tap w-full py-2 leading-6 hover:text-probe">{name}</Link></li>)}
        </ul>
      </nav>
    </>
  );
}
