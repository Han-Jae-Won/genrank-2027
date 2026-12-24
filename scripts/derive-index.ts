/** 브랜드, 질문, 분야별 화면이 읽는 derived/index.json을 적는다. 가장 새 주와 그 앞주를 견준다. */
import { join } from "node:path";
import { deriveIndex } from "../src/lib/index-pages.ts";
import { DERIVED, read, write } from "./io.ts";
import { entities, weeks } from "./load.ts";

const names = new Map(read<{ key: string; ko: string }[]>("data/category-map.json").map((c) => [c.key, c.ko]));
const index = deriveIndex(weeks(), entities(), (key) => names.get(key) ?? key);
write(join(DERIVED, "index.json"), index);
console.log(`브랜드 ${index.brands.length}곳, 질문 ${index.questions.length}개`);
