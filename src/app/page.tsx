import { Dashboard } from "@/components/dashboard";
import { Watch } from "@/components/watch";
import { latestEdition, toCard } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export default async function Home() {
  const { summary: s, cases, measured } = await latestEdition();
  const cards = cases.map(toCard);
  return (
    <>
      <h1 className="mt-8 max-w-3xl text-balance text-3xl font-extrabold leading-tight sm:text-4xl">지난주까지 AI가 추천하던 브랜드, 이번 주엔 왜 없을까?</h1>
      <p className="mt-3 max-w-2xl leading-7 text-sub">월요일 주간 보고 전에, 우리 브랜드가 빠진 AI 답변을 찾아 두 주의 원문과 사라진 인용 출처를 확인하세요.</p>
      {s ? (
        <>
          <p className="mt-5 max-w-3xl text-lg leading-8">
            AI가 {weekName(s.prevWeek)}에 1~5위로 꼽은 {s.topSpots.toLocaleString()}자리 가운데{" "}
            <strong className="text-gone">{s.vanished.toLocaleString()}자리({pct(s.vanished, s.topSpots)}%)</strong>가 한 주 만에 같은 AI의 같은 질문에서 사라졌습니다.
            {s.gone > 0 && <> 그 앞주에 사라졌던 {s.gone.toLocaleString()}자리 중 이번 주에 돌아온 것은 {s.back.toLocaleString()}자리입니다.</>}
          </p>
          <p className="mb-5 mt-1 text-sm leading-6 text-sub">
            측정 주: {s.prevWeek} → {s.currWeek}. 질문 {s.questions}개, 답변 {s.answers}쌍 비교. 같은 회사의 다른 제품이 남아 있으면 사라진 것으로 세지 않습니다. 사건 {s.found}건 중 뚜렷한 {cases.length}건을 싣습니다. 출처: GenRank.com
          </p>
          <Watch cases={cards} measured={measured} currWeek={s.currWeek} />
          <Dashboard cases={cards} />
        </>
      ) : (
        <p className="mt-10 rounded-md bg-tray p-6 leading-7">아직 견줄 두 주의 자료가 없습니다. 매주 월요일 낮 12시에 새 측정 주를 받습니다.</p>
      )}
    </>
  );
}
