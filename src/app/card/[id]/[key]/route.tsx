import { cardImage } from "@/lib/card";
import { brandPages, index } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

export const dynamic = "force-static";
export const dynamicParams = false;
export async function generateStaticParams() {
  const [{ questions }, brands] = await Promise.all([index(), brandPages()]);
  return [
    ...brands.map((b) => ({ id: "brand", key: b.key })), ...questions.map((q) => ({ id: "question", key: q.slug })),
    ...[...new Set(questions.map((q) => q.categoryKey))].map((key) => ({ id: "category", key })),
  ];
}

export async function GET(_: Request, { params }: RouteContext<"/card/[id]/[key]">) {
  const { id, key } = await params;
  const [{ questions, weeks }, brands] = await Promise.all([index(), brandPages()]);
  const foot = `${weekName(weeks.at(-2)!)} → ${weekName(weeks.at(-1)!)}`;
  if (id === "brand") {
    const b = brands.find((x) => x.key === key)!;
    return cardImage({ head: "브랜드", title: b.name, move: `AI 답 ${b.prev}곳 → ${b.curr}곳`, lines: [`“${b.spots[0].question}” 등 질문 ${new Set(b.spots.map((s) => s.topicId)).size}개`], foot });
  }
  if (id === "question") {
    const q = questions.find((x) => x.slug === key)!, top = q.answers.filter((a) => a.comparable).flatMap((a) => a.prev.filter((b) => b.rank <= 5));
    return cardImage({ head: q.category, title: `“${q.text}”`, move: `${top.length}자리 중 ${top.filter((b) => b.only).length}자리가 사라짐`, lines: [`AI ${q.answers.length}곳의 답을 한 주 간격으로 견줬습니다.`], foot });
  }
  const mine = questions.filter((q) => q.categoryKey === key), down = brands.filter((b) => b.categories[0] === key && b.curr < b.prev).sort((a, b) => b.prev - b.curr - a.prev + a.curr);
  return cardImage({ head: "분야", title: mine[0].category, move: "이번 주에 밀려난 브랜드", lines: [down.slice(0, 3).map((b) => `${b.name} ${b.prev}곳 → ${b.curr}곳`).join(", ") || "줄어든 브랜드가 없습니다."], foot });
}
