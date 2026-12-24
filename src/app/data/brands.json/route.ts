import { brandsFile } from "@/lib/snapshots";

export const dynamic = "force-static";
/** 첫 화면의 브랜드 찾기가 받아 가는 자료 */
export const GET = async () => Response.json(await brandsFile());
