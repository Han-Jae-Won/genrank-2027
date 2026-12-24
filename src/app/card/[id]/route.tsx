import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { moveText } from "@/lib/labels";
import { allCases, caseById, latestEdition } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = async () => [{ id: "home" }, ...(await allCases()).map(({ id }) => ({ id }))];

const font = (name: string) => readFile(join(process.cwd(), "assets/fonts", name));

/** 공유 카드이자 페이지 미리보기 그림 (1200x630) */
export async function GET(_: Request, { params }: RouteContext<"/card/[id]">) {
  const { id } = await params;
  const c = id === "home" ? undefined : await caseById(id);
  const s = (await latestEdition()).summary;
  const [medium, bold] = await Promise.all([font("Pretendard-Medium.otf"), font("Pretendard-Bold.otf")]);
  const title = c ? c.brand : "지난주까지 AI가 추천하던 브랜드,";
  const move = c ? moveText(c) : "이번 주엔 왜 없을까?";
  const line = c ? `“${c.question}”` : s ? `1~5위 ${s.topSpots.toLocaleString()}자리 중 ${s.vanished.toLocaleString()}자리가 한 주 만에 사라졌습니다.` : "두 주의 답변 원문과 인용 출처를 맞대어 봅니다.";
  const foot = c ? `${c.ai}, ${weekName(c.prevWeek)} → ${weekName(c.currWeek)}` : s ? `${weekName(s.prevWeek)} → ${weekName(s.currWeek)}` : "";
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0d10", color: "#e8edf2", padding: "56px 64px", fontFamily: "Pretendard", wordBreak: "keep-all" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#a3afbd" }}><span>AI 기억 소멸 부검실</span><span>{c?.category ?? ""}</span></div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: title.length > 16 ? 60 : 84, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
        <div style={{ fontSize: c ? 84 : 60, fontWeight: 700, color: "#ff9d9d", lineHeight: 1.25 }}>{move}</div>
        <div style={{ marginTop: 24, fontSize: 34, lineHeight: 1.4 }}>{line}</div>
        {c && c.lostCitations.length > 0 && <div style={{ marginTop: 8, fontSize: 30, color: "#a3afbd" }}>{`함께 사라진 인용 출처 ${c.lostCitations.length}곳`}</div>}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #29313b", paddingTop: 24, fontSize: 28, color: "#a3afbd" }}><span>{foot}</span><span style={{ color: "#67d6ea" }}>예시 자료 (실제 측정 아님)</span></div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Pretendard", data: medium, weight: 500 }, { name: "Pretendard", data: bold, weight: 700 }] },
  );
}
