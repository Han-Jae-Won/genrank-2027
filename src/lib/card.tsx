import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export interface Card { head?: string; title: string; move?: string; lines: string[]; foot: string }
const fonts = Promise.all((["Medium", "Bold"] as const).map((w) => readFile(join(process.cwd(), "assets/fonts", `Pretendard-${w}.otf`))));

/** 공유 카드이자 페이지 미리보기 그림 (1200x630) */
export async function cardImage({ head = "", title, move, lines, foot }: Card) {
  const [medium, bold] = await fonts;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0d10", color: "#e8edf2", padding: "56px 64px", fontFamily: "Pretendard", wordBreak: "keep-all" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#a3afbd" }}><span>AI 기억 소멸 부검실</span><span>{head}</span></div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: title.length > 32 ? 46 : title.length > 16 ? 60 : 84, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
        {move && <div style={{ fontSize: move.length > 14 ? 52 : 84, fontWeight: 700, color: "#ff9d9d", lineHeight: 1.25 }}>{move}</div>}
        {lines.map((l, i) => <div key={i} style={{ marginTop: i ? 8 : 24, fontSize: i ? 30 : 34, lineHeight: 1.4, color: i ? "#a3afbd" : "#e8edf2" }}>{l}</div>)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #29313b", paddingTop: 24, fontSize: 28, color: "#a3afbd" }}><span>{foot}</span><span style={{ color: "#67d6ea" }}>출처: GenRank.com</span></div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Pretendard", data: medium, weight: 500 }, { name: "Pretendard", data: bold, weight: 700 }] },
  );
}
