import DiffMatchPatch from "diff-match-patch";

export type Piece = { kind: "same" | "gone" | "new"; text: string };

/** 낱말 단위로 견준다. 글자 단위로 견주면 한글이 음절 중간에서 끊겨 읽을 수 없다. */
export function diffWords(before: string, after: string): { pieces: Piece[]; kept: number } {
  const ids = new Map<string, string>(), words: string[] = [];
  const encode = (text: string) => (text.match(/\n+|[^\S\n]+|[^\s]+/g) ?? []).map((w) => {
    let c = ids.get(w);
    // 글자 하나로 낱말 하나를 나타낸다. 0xD800부터는 쌍으로 쓰는 구간이라 닿지 않아야 한다.
    if (!c) { c = String.fromCharCode(words.length + 1); ids.set(w, c); words.push(w); }
    return c;
  }).join("");
  const a = encode(before), b = encode(after);
  const dmp = new DiffMatchPatch();
  const diffs = dmp.diff_main(a, b, false);
  dmp.diff_cleanupSemantic(diffs);
  const decode = (s: string) => [...s].map((c) => words[c.charCodeAt(0) - 1]).join("");
  let same = 0;
  const pieces = diffs.map(([op, s]): Piece => {
    const text = decode(s);
    if (op === 0) same += text.replace(/\s/g, "").length;
    return { kind: op === 0 ? "same" : op < 0 ? "gone" : "new", text };
  });
  const size = before.replace(/\s/g, "").length;
  return { pieces, kept: size ? same / size : 0 };
}
