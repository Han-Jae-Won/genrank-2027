/** 한국 원자료를 주마다 normalized/{YYYY-WW}.json으로 다듬는다. 서식을 걷고, 인용 출처의 종류를 나눈다. */
import { join } from "node:path";
import { normalizeWeek } from "../src/lib/normalize.ts";
import { weekLabel } from "../src/lib/week.ts";
import { NORMALIZED, rawPaths, readRaw, write } from "./io.ts";

for (const path of rawPaths("KR")) {
  const week = normalizeWeek(readRaw(path));
  if (!week.topics.length) continue;
  write(join(NORMALIZED, `${weekLabel(week.week)}.json`), week);
  console.log(`${week.week}: 질문 ${week.topics.length}개, 답변 ${week.topics.reduce((n, t) => n + t.answers.length, 0)}개`);
}
