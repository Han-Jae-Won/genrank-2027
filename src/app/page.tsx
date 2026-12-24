import { Dashboard } from "@/components/dashboard";
import { Watch } from "@/components/watch";
import { findingOf } from "@/lib/finding";
import { latestEdition, toCard } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const n = (x: number) => x.toLocaleString("ko-KR");

export default async function Home() {
  const { summary: s, cases, measured, checked } = await latestEdition();
  const cards = cases.map((c) => toCard(c, s?.comeback));
  const f = findingOf(cards);
  return (
    <>
      <h1 className="mt-8 max-w-4xl text-balance text-3xl font-extrabold leading-tight sm:text-4xl">
        {f ? <>AI가 더는 인용하지 않는 글 {n(f.alive + f.gone)}곳을 열어 보니, <span className="text-probe">{n(f.alive)}곳은 그대로 살아 있었습니다</span></> : "지난주까지 AI가 추천하던 브랜드, 이번 주엔 왜 없을까?"}
      </h1>
      <p className="mt-3 max-w-2xl leading-7 text-sub">월요일 주간 보고 전에, 우리 브랜드가 빠진 AI 답변을 찾아 고칠 일인지 기다릴 일인지 가리세요.</p>
      {s ? (
        <>
          {f && (
            <p className="mt-4 max-w-3xl text-lg leading-8">
              살아 있는 글 가운데 {n(f.named)}곳에는 사라진 브랜드의 이름도 남아 있고, 지워진 글은 {n(f.gone)}곳입니다.
            </p>
          )}
          <p className="mt-3 max-w-3xl leading-7">
            AI가 {weekName(s.prevWeek)}에 1~5위로 꼽은 {n(s.topSpots)}자리 가운데{" "}
            <strong className="text-gone">{n(s.vanished)}자리({pct(s.vanished, s.topSpots)}%)</strong>가 한 주 만에 같은 AI의 같은 질문에서 사라졌습니다.
            {s.gone > 0 && <> 그 앞주에 사라졌던 {n(s.gone)}자리 중 이번 주에 돌아온 것은 {n(s.back)}자리입니다.</>}
          </p>
          <p className="mb-5 mt-1 text-sm leading-6 text-sub">
            측정 주: {s.prevWeek} → {s.currWeek}. 질문 {s.questions}개, 답변 {n(s.answers)}쌍 비교. 사건 {n(s.found)}건 중 뚜렷한 {cases.length}건을 싣습니다.
            {f && ` 그 사건들에서 빠진 인용 글 ${n(f.pages)}곳을 ${checked}에 열었고, ${n(f.unknown)}곳은 접속을 막거나 내용을 읽을 수 없어 셈에서 뺐습니다.`} 출처: GenRank.com
          </p>
          <Watch cases={cards} measured={measured} currWeek={s.currWeek} />
          <Dashboard cases={cards} checkedOn={checked} />
        </>
      ) : (
        <p className="mt-10 rounded-md bg-tray p-6 leading-7">아직 견줄 두 주의 자료가 없습니다. 매주 월요일 낮 12시에 새 측정 주를 받습니다.</p>
      )}
    </>
  );
}
