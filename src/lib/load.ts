"use client";

import { useCallback, useEffect, useState } from "react";

const TIMEOUT_MS = 12_000, SLOW_MS = 1500;
export type Load<T> = { state: "idle" | "loading" | "slow" } | { state: "done"; data: T } | { state: "failed"; why: string };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}
const why = (e: unknown) => (typeof navigator !== "undefined" && !navigator.onLine ? "인터넷 연결이 끊겨 있습니다."
  : (e as Error).name === "TimeoutError" ? "12초를 기다렸지만 자료가 오지 않았습니다." : "자료를 받지 못했습니다.");

/** 저장된 자료를 받아 온다. 늦으면 늦다고, 실패하면 까닭을 알려 준다. url이 null이면 받지 않는다. */
export function useLoad<T>(url: string | null): [Load<T>, () => void] {
  const [got, setGot] = useState<{ url: string; load: Load<T> } | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!url) return;
    let live = true;
    const put = (load: Load<T>) => { if (live) setGot({ url, load }); };
    const slow = setTimeout(() => put({ state: "slow" }), SLOW_MS);
    getJson<T>(url).then((data) => put({ state: "done", data }), (e) => put({ state: "failed", why: why(e) })).finally(() => clearTimeout(slow));
    return () => { live = false; clearTimeout(slow); };
  }, [url, turn]);
  const retry = useCallback(() => { setGot(null); setTurn((n) => n + 1); }, []);
  return [!url ? { state: "idle" } : got?.url === url ? got.load : { state: "loading" }, retry];
}
