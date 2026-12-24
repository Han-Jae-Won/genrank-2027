import type { Metadata } from "next";
import { MarketGapChart } from "@/components/charts";
import { brandUrl, categoryUrl, MARKET } from "@/lib/labels";
import { passports } from "@/lib/snapshots";
import { weekName } from "@/lib/week";

export const metadata: Metadata = {
  title: "한·미·일 AI 여권",
  description: "같은 분야를 한국, 북미, 일본의 AI에게 물었을 때 추천 브랜드와 인용 사이트가 얼마나 다른지 봅니다. 출처: GenRank.com",
  alternates: { canonical: "/passport" },
  openGraph: { title: "국경을 넘으면 AI의 추천도 바뀔까?", description: "한국, 북미, 일본의 AI가 12개 분야에서 꼽은 상위 5곳과 인용 사이트를 견줍니다. 출처: GenRank.com", images: ["/card/passport"] },
};
const CODES = ["KR", "US", "JP"] as const;
const pct = (n: number) => Math.round(n * 100);

export default async function PassportPage() {
  const entries = await passports();
  return (
    <>
      <h1 className="mt-8 text-balance text-3xl font-extrabold leading-tight sm:text-4xl">국경을 넘으면 AI의 추천도 바뀔까?</h1>
      <p className="mt-3 max-w-2xl leading-7 text-sub">같은 분야를 한국, 북미, 일본에서 물었을 때 AI가 꼽은 상위 5곳입니다. 괴리도가 높을수록 세 나라의 추천이 다릅니다.</p>
      {entries.length ? (
        <>
          <p className="mt-3 text-sm leading-6 text-sub">
            측정 주: {CODES.map((m) => `${MARKET[m].name} ${weekName(entries[0].markets[m].week)}`).join(", ")}. 한국은 매주, 북미와 일본은 매달 잽니다. 출처: GenRank.com
          </p>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {entries.map((e) => (
              <li key={e.topicId} className="grid gap-x-8 gap-y-4 py-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
                <div>
                  <h2 className="text-lg font-bold">{e.titleKo}</h2>
                  <p className="text-sm text-sub">{e.titleEn}, {e.titleJa}</p>
                  <p className="mt-2 text-sm text-sub">괴리도 <strong className="text-2xl text-ink">{e.gapScore}</strong> / 100</p>
                </div>
                <div className="grid grid-cols-3 gap-x-3 sm:gap-x-6">
                  {CODES.map((m) => (
                    <div key={m} className="min-w-0">
                      <a className="tap link text-sm" href={categoryUrl(e.key, m)}>{MARKET[m].name}</a>
                      <ol className="space-y-1 text-sm leading-5 sm:text-base sm:leading-6">
                        {e.markets[m].brands.map((b, i) => <li key={b.slug} className={i ? "" : "font-bold"}><a className="hover:underline" href={brandUrl(b.slug, m)}>{b.name}</a></li>)}
                      </ol>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <section className="mt-12 max-w-3xl">
            <h2 className="panel-title">AI는 어느 나라 사이트를 읽었나</h2>
            <p className="mb-4 mt-1 text-sm leading-6 text-sub">많이 인용된 사이트 50곳의 인용 중 그 나라 사이트가 차지한 비중입니다. 북미는 나라 도메인을 거의 쓰지 않아, 한국과 일본, 다른 나라 도메인이 아닌 곳을 모두 현지로 셌습니다. 그래서 북미는 높게 나옵니다.</p>
            <MarketGapChart data={entries.map((e) => ({ title: e.titleKo, KR: pct(e.markets.KR.localDomainRatio), US: pct(e.markets.US.localDomainRatio), JP: pct(e.markets.JP.localDomainRatio) }))} />
          </section>
          <p className="mt-8 max-w-3xl text-sm leading-6 text-sub">괴리도 계산: 1위가 서로 다른 나라 쌍의 비율에 50점, 상위 5곳이 겹치지 않는 비율에 50점을 줍니다. 제품은 회사나 상표로 묶고, 나라마다 표기가 다른 같은 이름은 하나로 봅니다.</p>
        </>
      ) : <p className="mt-10 rounded-md bg-tray p-6 leading-7">세 나라의 자료를 아직 받지 못했습니다.</p>}
    </>
  );
}
