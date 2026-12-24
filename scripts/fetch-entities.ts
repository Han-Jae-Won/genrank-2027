/** 사건이 난 브랜드의 별칭과 공식 사이트를 받아 data/entities.json에 모은다. 이미 받은 브랜드는 다시 묻지 않는다. */
import { deriveAutopsies } from "../src/lib/autopsy.ts";
import type { EntityInfo } from "../src/types/genrank.ts";
import { calls, get } from "./api.ts";
import { write } from "./io.ts";
import { entities, ENTITIES, weeks } from "./load.ts";

const known = new Map(entities().map((e) => [e.slug, e]));
const all = weeks();
const cases = all.flatMap((_, i) => deriveAutopsies(all.slice(0, i + 1), entities()).cases);
const wanted = [...new Set(cases.map((c) => c.brandSlug))].filter((s) => !known.has(s));
for (const slug of wanted) {
  const res = await get<{ entity: EntityInfo }>(`/entities/${encodeURIComponent(slug)}`, "ko");
  if (res) known.set(slug, { id: res.entity.id, slug, name: res.entity.name, aliases: res.entity.aliases ?? [], website: res.entity.website ?? null });
}
write(ENTITIES, [...known.values()], 1);
console.log(`브랜드 ${wanted.length}곳을 새로 물었습니다. 호출 ${calls}번`);
