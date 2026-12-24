import { editionOf, latestCards } from "@/lib/snapshots";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = async () => (await latestCards()).map(({ id }) => ({ id }));

/** 넓은 화면에서 사건을 고를 때 받아 가는 자료 */
export async function GET(_: Request, { params }: RouteContext<"/data/case/[id]">) {
  const { id } = await params;
  const card = (await latestCards()).find((c) => c.id === id);
  if (!card) return Response.json({ error: "없는 사건입니다." }, { status: 404 });
  return Response.json({ card, checked: (await editionOf(card.currWeek)).checked });
}
