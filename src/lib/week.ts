const DAY = 86_400_000;

/** GenRank의 한 주는 일요일에 시작한다. 폴더 이름은 그 일요일이 든 ISO 주차로 적는다. 2026-12-20 -> 2026-W51 */
export function weekLabel(sunday: string): string {
  const d = new Date(`${sunday}T00:00:00Z`);
  const thursday = new Date(d.getTime() + (4 - (d.getUTCDay() || 7)) * DAY);
  const first = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const n = Math.floor((thursday.getTime() - first) / DAY / 7) + 1;
  return `${thursday.getUTCFullYear()}-W${String(n).padStart(2, "0")}`;
}

/** 2026-12-20 -> 12월 20일 주 */
export function weekName(sunday: string): string {
  const [, m, d] = sunday.split("-").map(Number);
  return `${m}월 ${d}일 주`;
}

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
