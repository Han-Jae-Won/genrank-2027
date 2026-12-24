/** 비교하기 쉽게 마크다운 서식만 걷어 낸다. 낱말은 바꾸지 않는다. */
export function plain(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/!?\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")
    .replace(/^[ \t]*\|?[ \t:|-]*-{3,}[ \t:|-]*\|?[ \t]*\n?/gm, "")
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*>[ \t]?/gm, "")
    .replace(/^([ \t]*)[*+-][ \t]+/gm, "$1• ")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/^[ \t]*\|(.*)\|[ \t]*$/gm, (_, row: string) => row.split("|").map((x) => x.trim()).filter(Boolean).join(" · "))
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const squash = (s: string) => s.normalize("NFC").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^\p{L}\p{N}]/gu, "");

export function mentions(text: string, names: string[]): boolean {
  const body = text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return names.some((n) => { const s = squash(n); return s.length >= 2 && body.includes(s); });
}

/** 이름이 나오는 줄부터 max자 안에서 준다. 없으면 앞부분을 준다. others의 이름이 나오는 줄 앞에서 멈춘다. */
export function excerpt(text: string, names: string[], max = 260, others: string[] = []): string {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const at = lines.findIndex((l) => mentions(l, names));
  let out = "";
  for (const line of lines.slice(Math.max(at, 0))) {
    if (out && (out.length + line.length > max || mentions(line, others))) break;
    out += (out ? "\n" : "") + line;
  }
  return out.length > max ? `${out.slice(0, max).trimEnd()}…` : out;
}
