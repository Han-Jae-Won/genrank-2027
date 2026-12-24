"use client";

import { useState } from "react";
import { type Report, reportText } from "@/lib/report";

export function ReportActions({ report }: { report: Report }) {
  const [note, setNote] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(reportText(report, location.href));
      setNote("복사했습니다. 메신저나 메일에 붙여 넣으세요.");
    } catch {
      setNote("복사하지 못했습니다. 본문을 선택해 복사해 주세요.");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <button type="button" onClick={copy} className="tap rounded-md bg-probe px-5 font-semibold text-ground">글로 복사</button>
      <button type="button" onClick={() => window.print()} className="tap rounded-md border border-line px-5 font-semibold hover:bg-tray">인쇄하거나 PDF로 저장</button>
      <span role="status" className="text-sm text-sub">{note}</span>
    </div>
  );
}
