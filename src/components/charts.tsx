"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MARKET } from "@/lib/labels";
import { weekName } from "@/lib/week";
import type { Rank } from "@/types/genrank";

const tick = { fill: "#a3afbd", fontSize: 13 };
const tooltip = {
  contentStyle: { background: "#12161b", border: "1px solid #29313b", borderRadius: 6 },
  labelStyle: { color: "#e8edf2" }, itemStyle: { color: "#e8edf2" },
};

/** 순위 곡선. 답에 없던 주는 선을 끊는다. */
export function RankDecayChart({ weeks, ranks, ai }: { weeks: string[]; ranks: Rank[]; ai: string }) {
  const data = weeks.map((w, i) => ({ week: weekName(w).replace(" 주", ""), rank: typeof ranks[i] === "number" ? ranks[i] : null }));
  const max = Math.max(5, ...ranks.map((r) => (typeof r === "number" ? r : 0)));
  return (
    <div className="h-56" role="img" aria-label={`${ai} 순위: ${data.map((d) => `${d.week} ${d.rank ? `${d.rank}위` : "순위 없음"}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 224 }}>
        <LineChart data={data} margin={{ top: 24, right: 28, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#29313b" vertical={false} />
          <XAxis dataKey="week" tick={tick} tickLine={false} axisLine={{ stroke: "#29313b" }} padding={{ left: 24, right: 24 }} />
          <YAxis reversed domain={[1, max]} ticks={[1, Math.ceil(max / 2), max]} allowDecimals={false} tick={tick} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `${v}위`} />
          <Tooltip {...tooltip} formatter={(v) => [`${v}위`, ai]} />
          <Line dataKey="rank" stroke="#0891b2" strokeWidth={2} dot={{ r: 5, fill: "#0891b2", stroke: "#0b0d10", strokeWidth: 2 }} connectNulls={false} isAnimationActive={false}>
            <LabelList dataKey="rank" position="top" offset={10} fill="#e8edf2" fontSize={14} formatter={(v) => (v ? `${v}위` : "")} />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** 나라마다 AI가 그 나라 사이트를 인용한 비중 */
export function MarketGapChart({ data }: { data: { title: string; KR: number; US: number; JP: number }[] }) {
  return (
    <div>
      <ul className="flex gap-5 text-sm text-sub">
        {(["KR", "US", "JP"] as const).map((m) => <li key={m} className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: MARKET[m].color }} />{MARKET[m].name}</li>)}
      </ul>
      <div className="mt-2" style={{ height: data.length * 76 + 40 }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: data.length * 76 + 40 }}>
          <BarChart data={data} layout="vertical" barGap={2} barCategoryGap="24%" margin={{ top: 4, right: 44, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#29313b" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} ticks={[0, 50, 100]} tick={tick} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
            <YAxis type="category" dataKey="title" tick={tick} tickLine={false} axisLine={{ stroke: "#29313b" }} width={92} />
            <Tooltip {...tooltip} cursor={{ fill: "#12161b" }} formatter={(v) => `${v}%`} />
            {(["KR", "US", "JP"] as const).map((m) => (
              <Bar key={m} dataKey={m} name={MARKET[m].name} fill={MARKET[m].color} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey={m} position="right" fill="#a3afbd" fontSize={13} formatter={(v) => `${v}%`} />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
