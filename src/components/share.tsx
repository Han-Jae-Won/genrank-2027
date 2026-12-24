"use client";

import { useState } from "react";

export function Share({ id, title }: { id: string; title: string }) {
  const [note, setNote] = useState("");
  const url = () => `${location.origin}/autopsy/${id}`;
  async function card() {
    try {
      const res = await fetch(`/card/${id}`);
      if (!res.ok) throw new Error(String(res.status));
      const file = new File([await res.blob()], "부검-기록.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ files: [file], text: `${title}\n${url()}` });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(a.href);
      setNote("그림을 저장했습니다.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("그림을 만들지 못했습니다. 링크를 복사해 주세요.");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${title}\n${url()}\n출처: GenRank.com`);
      setNote("링크를 복사했습니다.");
    } catch {
      setNote("복사하지 못했습니다. 주소창의 주소를 써 주세요.");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={card} className="tap rounded-md border border-line px-5 font-semibold hover:bg-tray">부검 기록 카드 공유</button>
      <button type="button" onClick={copy} className="tap rounded-md border border-line px-5 font-semibold hover:bg-tray">링크 복사</button>
      <span role="status" className="text-sm text-sub">{note}</span>
    </div>
  );
}
