"use client";

import Link from "next/link";

export default function ErrorScreen({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="py-20 text-center">
      <h1 className="text-2xl font-bold">화면을 열지 못했습니다</h1>
      <p className="mt-2 leading-7 text-sub">저장된 자료를 읽다가 문제가 생겼습니다. 지켜보는 브랜드와 체크한 일은 이 기기에 그대로 있습니다.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={reset} className="tap rounded-md bg-probe px-5 font-semibold text-ground">다시 열기</button>
        <Link href="/" className="tap rounded-md border border-line px-5 font-semibold">첫 화면으로</Link>
      </div>
    </div>
  );
}
