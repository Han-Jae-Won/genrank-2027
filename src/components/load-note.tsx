import type { Load } from "@/lib/load";

/** 기다리는 중, 늦어짐, 실패를 같은 말투로 알린다. */
export function LoadNote({ load, retry, what }: { load: Load<unknown>; retry: () => void; what: string }) {
  if (load.state === "done" || load.state === "idle") return null;
  if (load.state === "failed") {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-x-3 leading-7">
        <span><strong className="text-gone">{what} 열지 못했습니다.</strong> {load.why}</span>
        <button type="button" onClick={retry} className="tap link">다시 시도</button>
      </p>
    );
  }
  return <p role="status" className="py-2 leading-7 text-sub">{load.state === "slow" ? `평소보다 오래 걸립니다. ${what} 아직 받는 중입니다.` : `${what} 여는 중입니다.`}</p>;
}
