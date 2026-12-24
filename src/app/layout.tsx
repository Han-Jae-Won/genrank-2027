import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/labels";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";


const title = "AI 기억 소멸 부검실";
const description = "지난주까지 AI가 추천하던 브랜드가 이번 주에 왜 사라졌는지, 두 주의 답변 원문과 사라진 인용 출처를 맞대어 보여 줍니다.";

export const metadata: Metadata = {
  robots: { index: false },
  metadataBase: new URL(SITE_URL),
  title: { default: `${title}: 이번 주 AI 답변에서 사라진 브랜드`, template: `%s | ${title}` },
  description,
  openGraph: { siteName: title, locale: "ko_KR", type: "website", title, description, images: ["/card/home"] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0b0d10" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="antialiased">
      <body className="flex min-h-dvh flex-col">
        <p className="sticky top-0 z-10 bg-[#f2c94c] px-4 py-2 text-center text-sm font-bold text-ground">예시 자료입니다. 브랜드, 답변, 숫자는 모두 지어낸 것이고 GenRank 측정 결과가 아닙니다.</p>
        <header className="border-b border-line">
          <nav className="mx-auto flex max-w-[1440px] items-center gap-x-6 px-4 lg:px-6">
            <Link href="/" className="tap mr-auto font-bold">AI 기억 소멸 부검실</Link>
            <Link href="/" className="tap hidden text-sub hover:text-ink sm:inline-flex">이번 주 사건</Link>
            <Link href="/passport" className="tap text-sub hover:text-ink">한·미·일 여권</Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 lg:px-6">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-[1440px] px-4 py-6 text-sm leading-6 text-sub lg:px-6">
            <p className="font-semibold text-ink">예시 자료</p>
            <p>지금 보이는 내용은 화면 확인용 예시입니다. 실제 자료가 들어오면 여기에 출처를 적습니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
