/** 나라마다 가장 새 측정으로 한미일 추천 격차를 derived/passports.json에 적는다. */
import { join } from "node:path";
import { derivePassports, MARKETS, type Aliases } from "../src/lib/passport.ts";
import { DERIVED, rawPaths, read, readRaw, write } from "./io.ts";

const latest = Object.fromEntries(MARKETS.flatMap((m) => {
  const snap = rawPaths(m).map(readRaw).findLast((s) => s.categories.length);
  return snap ? [[m, snap]] : [];
}));
const entries = derivePassports(latest, read("data/category-map.json"), read<Aliases>("data/brand-aliases.json"));
write(join(DERIVED, "passports.json"), entries);
console.log(`여권 ${entries.length}개`);
