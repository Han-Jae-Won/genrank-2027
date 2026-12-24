import { join } from "node:path";
import type { EntityInfo, WeekSnapshot } from "../src/types/genrank.ts";
import { list, NORMALIZED, read, readIf } from "./io.ts";

/** 화면의 시간표에 쓰는 만큼만 */
const KEEP = 6;
export const weeks = () => list(NORMALIZED).slice(-KEEP).map((f) => read<WeekSnapshot>(join(NORMALIZED, f)));
export const ENTITIES = "data/entities.json";
export const entities = () => readIf<EntityInfo[]>(ENTITIES, []);
