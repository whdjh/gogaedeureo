import Link from "next/link";
import { formatWeekKo, getGenRankData, getQuestionDisplayTitle } from "@/lib/genrank-data";
import {
  getCrossCompatibilityReport,
  getDataDiscoveries,
  getProductsWithGenRank,
  getZeroMentionHighlights,
} from "@/lib/products";
import { formatKrw } from "@/lib/ergonomics";
import { DeskPostureApp } from "@/components/DeskPostureApp";

interface HomePageProps {
  searchParams: Promise<{ demo?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const demoMode = params?.demo ?? null;
  const snapshot = getGenRankData();
  const products = getProductsWithGenRank();
  const discoveries = getDataDiscoveries();
  const zero = getZeroMentionHighlights();
  const matrix = getCrossCompatibilityReport();
  const { summary } = snapshot;

  const pctDesk = Math.round((summary.mentionsDeskHeight / Math.max(1, summary.totalAnswers)) * 100);
  const pctLoad = Math.round((summary.mentionsLoadMargin / Math.max(1, summary.totalAnswers)) * 100);
  const pctEye = Math.round((summary.mentionsEyeLevel / Math.max(1, summary.totalAnswers)) * 100);

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#191f28]">
      {/* Distinctive millimeter ruler top border */}
      <div className="w-full bg-[#191f28] overflow-hidden" aria-hidden="true">
        <svg viewBox="0 0 600 14" className="w-full max-w-[580px] mx-auto h-3.5 block" preserveAspectRatio="none">
          {Array.from({ length: 61 }).map((_, i) => (
            <line
              key={i}
              x1={i * 10}
              y1={14}
              x2={i * 10}
              y2={i % 5 === 0 ? 3 : 8}
              stroke={i % 10 === 0 ? "#34d399" : "#4e5968"}
              strokeWidth={i % 5 === 0 ? 1.4 : 0.8}
            />
          ))}
        </svg>
      </div>

      {/* Focused single-line mobile-first header: straight into interactive physics canvas */}
      <header className="max-w-[580px] mx-auto px-4 pt-4 pb-3">
        <div className="flex items-center justify-between text-xs text-[#8b95a1] mb-1.5">
          <span className="font-extrabold text-[#191f28] text-sm tracking-tight">고개 들어</span>
          <a
            href="https://www.genrank.com/ko-kr"
            target="_blank"
            rel="noopener noreferrer"
            className="tabular-nums rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4e5968] border border-[#e5e8eb] hover:text-[#191f28]"
          >
            GenRank {formatWeekKo(snapshot.latestWeek)} ↗
          </a>
        </div>
        <h1 className="text-[20px] sm:text-[24px] font-extrabold tracking-tight leading-snug text-[#191f28]">
          고개 30도면 목에 2L 생수 9병 —
          <br />
          내 목 각도로 AI 추천 모니터암·받침대 다시 고르기
        </h1>
      </header>

      <main className="max-w-[580px] mx-auto px-4 pb-24 space-y-5">
        {/* Explicit SSR error / slow / API / empty state handlers */}
        {demoMode === "slow" && (
          <div role="status" className="rounded-2xl bg-[#fef7e6] text-[#92400e] px-4 py-3 text-xs font-medium">
            응답이 3초를 넘고 있습니다. 지난 측정 주({formatWeekKo(snapshot.latestWeek)}) 저장 자료로 먼저 화면을 엽니다.
          </div>
        )}
        {demoMode === "api" && (
          <div role="alert" className="rounded-2xl bg-[#fff0f1] text-[#c81e2b] px-4 py-3 text-xs font-medium flex items-center justify-between gap-2">
            <span>
              새 측정 주 자료를 불러오지 못했습니다(GenRank API 일시 오류). 저장된 {formatWeekKo(snapshot.latestWeek)} 스냅샷으로 계산을 이어갑니다.
            </span>
            <Link href="/" className="shrink-0 underline underline-offset-4 font-bold">
              다시 시도
            </Link>
          </div>
        )}
        {demoMode === "empty" && (
          <div role="status" className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb] text-[#4e5968] px-4 py-3 text-xs font-medium flex items-center justify-between gap-2">
            <span>조건에 맞는 제품 자료가 없습니다. 필터를 초기화해 전체 추천을 확인하세요.</span>
            <Link href="/" className="shrink-0 text-[#191f28] underline underline-offset-4 font-bold">
              초기화
            </Link>
          </div>
        )}

        <DeskPostureApp snapshot={snapshot} products={products} discoveries={discoveries} demoMode={demoMode} />

        {/* Cross-compatibility discovery: AI Top Monitors × AI Top Monitor Arms */}
        <section
          aria-labelledby="matrix-heading"
          className="rounded-3xl bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-4"
        >
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#f04452] tabular-nums">
              교차 제원 검산 · {formatWeekKo(matrix.latestWeek)} ({matrix.weeksCount}주 누적)
            </div>
            <h2 id="matrix-heading" className="text-lg font-bold tracking-tight text-[#191f28] leading-snug">
              AI 1~3위 모니터와 모니터암을 같이 사면{" "}
              <span className="text-[#f04452] tabular-nums">
                {matrix.totalPairs}조합 중 {matrix.riskPairs}개({matrix.riskPct}%)
              </span>
              가 장착 불가·처짐 위험
            </h2>
            <p className="text-xs text-[#4e5968] leading-relaxed">
              GenRank.com 상위 모니터 5종과 상위 모니터암 4종의 제조사 VESA·크기·내하중 75% 여유율을 교차 대조한 결과입니다.
              작업용 1위{" "}
              <a
                href={matrix.rows[0]?.genrankEntityUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#191f28] underline underline-offset-4"
              >
                Apple Studio Display({matrix.rows[0]?.genrankMentions}회)
              </a>
              는 기본 스탠드 일체형이라 VESA 암 장착 자체가 불가합니다.
            </p>
          </div>

          <div className="-mx-2 px-2 overflow-x-auto">
            <table className="w-full min-w-[460px] text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[#e5e8eb] text-[#8b95a1]">
                  <th className="py-2 pr-2 text-left font-semibold">AI 추천 모니터</th>
                  {matrix.arms.map((arm) => (
                    <th key={arm.slug} className="py-2 px-1.5 text-center font-semibold">
                      <a
                        href={arm.genrankEntityUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#191f28] hover:underline underline-offset-2 block"
                      >
                        {arm.name.replace("카멜마운트 ", "")}
                      </a>
                      <span className="text-[10px] text-[#8b95a1] font-normal tabular-nums">
                        {arm.mentions}회 · {arm.maxLoadKg}kg
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f4f6]">
                {matrix.rows.map((row) => (
                  <tr key={row.monitorName}>
                    <td className="py-2.5 pr-2 align-middle">
                      <a
                        href={row.genrankEntityUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#191f28] hover:underline underline-offset-2 block leading-tight"
                      >
                        {row.monitorName}
                      </a>
                      <span className="text-[10px] text-[#8b95a1] tabular-nums">
                        {row.genrankMentions}회 · {row.monitorSpec}
                      </span>
                    </td>
                    {row.cells.map((cell) => {
                      const cls =
                        cell.verdict === "incompatible"
                          ? "bg-[#fff0f1] text-[#f04452] font-bold"
                          : cell.verdict === "caution"
                            ? "bg-[#fef7e6] text-[#d97706] font-semibold"
                            : "bg-[#e8f7f1] text-[#03a66d] font-medium";
                      return (
                        <td key={cell.armSlug} className="py-2 px-1 text-center align-middle">
                          <span className={`inline-block rounded-lg px-1.5 py-1 tabular-nums leading-tight ${cls}`}>
                            {cell.reason}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 215만원 의자 vs 3.9만원 모니터암 역설 */}
          <div className="rounded-2xl bg-[#191f28] text-white p-4 space-y-2 text-xs">
            <div className="font-bold text-[#34d399]">
              215만 원 의자 vs 3.9만 원 모니터암의 역설
            </div>
            <p className="text-[#d1d6db] leading-relaxed">
              &ldquo;허리에 좋은 의자&rdquo; 질문에서 AI가{" "}
              <a
                href={matrix.chairParadox.chairEntityUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white font-bold underline underline-offset-4 tabular-nums"
              >
                {matrix.chairParadox.chairName}({matrix.chairParadox.chairMentions}회 · {formatKrw(matrix.chairParadox.chairPriceKrw)})
              </a>
              을 가장 많이 권하지만, 의자는 화면을 0cm도 올리지 못해 목 하중 개선은{" "}
              <strong className="text-[#ff6b78] tabular-nums">0kg</strong>입니다. 반면{" "}
              <a
                href={matrix.chairParadox.armEntityUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white font-bold underline underline-offset-4 tabular-nums"
              >
                {matrix.chairParadox.armName}({matrix.chairParadox.armMentions}회 · {formatKrw(matrix.chairParadox.armPriceKrw)})
              </a>
              은 30° 숙인 목을 5°까지 펴{" "}
              <strong className="text-[#34d399] tabular-nums">2L 생수 7병(-13.6kg)</strong>을 덜어냅니다.
            </p>
          </div>
        </section>

        {/* Clean visual GenRank finding card with direct GenRank links bound to each stat */}
        <section aria-labelledby="finding-heading" className="rounded-3xl bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-5">
          <div>
            <div className="text-xs font-semibold text-[#8b95a1]">
              GenRank.com 최근 {snapshot.weeks.length}주 실측 ({snapshot.weeks[snapshot.weeks.length - 1]} ~ {snapshot.latestWeek})
            </div>
            <h2 id="finding-heading" className="mt-1 text-lg font-bold tracking-tight text-[#191f28] leading-snug">
              AI 답변 <span className="tabular-nums">{summary.totalAnswers}편</span> 중 책상 높이를 말한 답은{" "}
              <span className="text-[#f04452] tabular-nums">{summary.mentionsDeskHeight}편</span>뿐
            </h2>
            <p className="mt-1 text-xs text-[#4e5968] leading-relaxed">
              모니터암({zero.armTotal}편)·노트북({zero.laptopTotal}편)·작업용 모니터({zero.proMonTotal}편) 답변{" "}
              <strong className="text-[#191f28] tabular-nums">{zero.zeroDeskAnswers}편</strong> 가운데 책상 높이를 적은 답은{" "}
              <strong className="text-[#f04452] tabular-nums">{zero.zeroDeskCount}편</strong>이었습니다.
            </p>
          </div>

          {/* 3 clean horizontal bars with direct GenRank source links */}
          <div className="space-y-3 text-xs">
            {[
              {
                label: "책상 높이 · 좌판 높이 언급",
                count: summary.mentionsDeskHeight,
                pct: pctDesk,
                color: "bg-[#f04452]",
                href: "https://www.genrank.com/ko-kr/q/office-desk-best-general-3",
              },
              {
                label: "내하중 여유율 · 처짐 언급",
                count: summary.mentionsLoadMargin,
                pct: pctLoad,
                color: "bg-[#d97706]",
                href: "https://www.genrank.com/ko-kr/q/office-desk-best-general-3",
              },
              {
                label: "눈높이 · 거북목 언급",
                count: summary.mentionsEyeLevel,
                pct: pctEye,
                color: "bg-[#191f28]",
                href: "https://www.genrank.com/ko-kr/q/electronics-computers-best-general",
              },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between font-medium">
                  <a
                    href={bar.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#4e5968] hover:text-[#191f28] underline underline-offset-4"
                  >
                    {bar.label} ↗
                  </a>
                  <span className="tabular-nums font-bold text-[#191f28]">
                    {bar.count}편 ({bar.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#f2f4f6] overflow-hidden">
                  <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${Math.max(3, bar.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Question list where the stat text itself links to GenRank.com */}
          <div className="divide-y divide-[#f2f4f6] pt-1">
            {snapshot.questions.map((q) => (
              <div key={q.slug} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/q/${q.slug}`}
                    className="text-xs sm:text-sm font-semibold text-[#191f28] hover:underline underline-offset-4 truncate"
                  >
                    {getQuestionDisplayTitle(q)}
                  </Link>
                  <span className="shrink-0 text-[11px] text-[#8b95a1] tabular-nums">
                    {formatWeekKo(q.latestWeek)}
                  </span>
                </div>
                <div className="text-[11px] text-[#4e5968] tabular-nums">
                  <a
                    href={q.genrankQuestionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-[#191f28] font-medium"
                  >
                    GenRank.com {q.stats.totalAnswers}편 원문 (눈높이 {q.stats.mentionsEyeLevel}편 · 책상높이 {q.stats.mentionsDeskHeight}편) ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SSR-crawlable index of curated products with direct GenRank brand links */}
        <section aria-label="검산한 AI 추천 제품 전체" className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <h2 className="font-bold text-[#191f28]">제원 검산 제품 전체 ({products.length}종)</h2>
            <span className="text-[#8b95a1]">상세 제원 · GenRank 브랜드</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {products.map((p) => (
              <span key={p.slug} className="inline-flex items-center rounded-xl bg-[#f4f5f7] px-2.5 py-1.5 text-[11px] gap-1.5">
                <Link href={`/item/${p.slug}`} className="font-semibold text-[#191f28] hover:underline underline-offset-4">
                  {p.name}
                </Link>
                <a
                  href={p.genrankEntityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#4e5968] hover:text-[#191f28] underline underline-offset-2 tabular-nums"
                >
                  {p.genrankMentions4w}회↗
                </a>
              </span>
            ))}
          </div>
        </section>

        {/* Clean minimal footer */}
        <footer className="px-2 pt-2 text-[11px] text-[#8b95a1] space-y-1.5 leading-relaxed">
          <p>
            출처:{" "}
            <a
              href="https://www.genrank.com/ko-kr"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4e5968] underline underline-offset-4 font-medium"
            >
              GenRank.com
            </a>{" "}
            API v2 ({formatWeekKo(snapshot.latestWeek)} 포함 최근 {snapshot.weeks.length}주, {summary.totalAnswers}편).
          </p>
          <p>
            경추 하중 공식: Kenneth K. Hansraj (2014), Surgical Technology International 25:277–279.
            제품 제원은 제조사 공개 자료 기준입니다.
          </p>
        </footer>
      </main>
    </div>
  );
}
