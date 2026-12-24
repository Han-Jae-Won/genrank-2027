/** 이어진 두 주씩 견줘 사건을 derived/autopsies/{YYYY-WW}.json에 적는다. 지난 사건에는 이번 주에 돌아왔는지도 적는다. */
import { join } from "node:path";
import { deriveAutopsies, laterOf } from "../src/lib/autopsy.ts";
import { daysBetween, weekLabel } from "../src/lib/week.ts";
import { DERIVED, read, write } from "./io.ts";
import { entities, weeks } from "./load.ts";

const names = new Map(read<{ key: string; ko: string }[]>("data/category-map.json").map((c) => [c.key, c.ko]));
const all = weeks(), info = entities(), newest = all.at(-1);

for (let i = 1; i < all.length; i++) {
  if (daysBetween(all[i - 1].week, all[i].week) !== 7) continue;
  const file = deriveAutopsies(all.slice(0, i + 1), info);
  for (const c of file.cases) {
    c.category = names.get(c.categoryKey) ?? c.categoryKey;
    c.later = laterOf(c, newest!, info);
  }
  write(join(DERIVED, "autopsies", `${weekLabel(all[i].week)}.json`), file);
  console.log(file.summary);
}
if (all.length < 2) console.log("견줄 두 주가 아직 없습니다.");
