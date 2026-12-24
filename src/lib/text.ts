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

/** 글자가 다르지만 같은 회사인 이름. GenRank의 별칭이 이어 주지 못한 것만 적는다. */
const SAME_MAKER = [["갤럭시", "galaxy", "삼성", "삼성전자", "samsung"], ["소니", "sony"], ["보스", "bose"], ["애플", "apple", "에어팟", "airpods"], ["젠하이저", "sennheiser"], ["신일", "shinil"], ["레이", "rei"]];

/** 이름들의 첫 낱말. 제품 이름은 대개 회사나 상표로 시작한다. */
export function makers(names: string[]): Set<string> {
  const out = new Set<string>();
  for (const name of names) {
    const word = squash(name.trim().split(/[\s(]+/)[0]);
    if (word.length < 2 || /^\d+$/.test(word)) continue;
    out.add(word);
    SAME_MAKER.find((g) => g.includes(word))?.forEach((w) => out.add(w));
  }
  return out;
}
/** 한쪽의 첫 낱말이 다른 쪽 이름에 들어 있으면 같은 회사로 본다. 헷갈리면 같은 쪽으로 기울어, 사라졌다고 하지 않는다. */
export function sameMaker(a: string[], b: string[]): boolean {
  const within = (x: string[], y: string[]) => { const whole = y.map(squash); return [...makers(x)].some((w) => whole.some((n) => n.includes(w))); };
  return within(a, b) || within(b, a);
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
