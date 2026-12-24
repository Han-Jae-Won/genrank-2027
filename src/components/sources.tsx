import { brandUrl, categoryUrl, questionUrl } from "@/lib/labels";

/** 이 자료가 나온 GenRank.com의 질문, 브랜드, 분야 페이지 */
export function Sources({ question, brand, category, className = "" }: {
  question?: string; brand?: { slug: string; name: string }; category?: { key: string; name: string }; className?: string;
}) {
  const links = [
    question && { href: questionUrl(question), text: "질문" },
    brand && { href: brandUrl(brand.slug), text: "브랜드", label: brand.name },
    category && { href: categoryUrl(category.key), text: "분야", label: category.name },
  ].filter((x) => !!x);
  if (links.length === 1) {
    const [l] = links;
    return <p className={`text-sm ${className}`}><a href={l.href} target="_blank" rel="noreferrer" aria-label={`GenRank.com 원본 ${l.text}${"label" in l ? `: ${l.label}` : ""}`} className="tap link">GenRank 원본</a></p>;
  }
  return (
    <p className={`flex flex-wrap items-center gap-x-4 text-sm text-sub ${className}`}>
      <span>GenRank 원본</span>
      {links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" aria-label={`GenRank.com 원본 ${l.text}${"label" in l ? `: ${l.label}` : ""}`} className="tap link">{l.text}</a>)}
    </p>
  );
}
