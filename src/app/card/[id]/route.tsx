import { cardImage } from "@/lib/card";
import { moveText } from "@/lib/labels";
import { allCases, caseById, latestEdition, passports } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = async () => [{ id: "home" }, { id: "passport" }, ...(await allCases()).map(({ id }) => ({ id }))];

export async function GET(_: Request, { params }: RouteContext<"/card/[id]">) {
  const { id } = await params;
  if (id === "passport") {
    const [first] = await passports();
    return cardImage({
      head: "한·미·일 여권", title: "국경을 넘으면", move: "AI의 추천도 바뀔까?", foot: "한국, 북미, 일본",
      lines: first ? [`${first.titleKo} 1위: 한국 ${first.markets.KR.brands[0].name}, 북미 ${first.markets.US.brands[0].name}, 일본 ${first.markets.JP.brands[0].name}`] : [],
    });
  }
  const c = await caseById(id);
  if (c) {
    return cardImage({
      head: c.category, title: c.brand, move: moveText(c), foot: `${c.ai}, ${weekName(c.prevWeek)} → ${weekName(c.currWeek)}`,
      lines: [`“${c.question}”`, ...(c.lostCitations.length ? [`함께 사라진 인용 출처 ${c.lostCitations.length}곳`] : [])],
    });
  }
  const s = (await latestEdition()).summary;
  return cardImage({
    title: "지난주까지 AI가 추천하던 브랜드,", move: "이번 주엔 왜 없을까?", foot: s ? `${weekName(s.prevWeek)} → ${weekName(s.currWeek)}` : "",
    lines: [s ? `1~5위 ${s.topSpots.toLocaleString("ko-KR")}자리 중 ${s.vanished.toLocaleString("ko-KR")}자리가 한 주 만에 사라졌습니다.` : "두 주의 답변 원문과 인용 출처를 맞대어 봅니다."],
  });
}
