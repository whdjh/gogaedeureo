import Link from "next/link";
import { formatWeekKo, getGenRankData, getQuestionDisplayTitle } from "@/lib/genrank-data";
import {
  getCrossCompatibilityReport,
  getProductsWithGenRank,
  getZeroMentionHighlights,
} from "@/lib/products";
import { DeskPostureApp } from "@/components/DeskPostureApp";

interface HomePageProps {
  searchParams: Promise<{ demo?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const demoMode = params?.demo ?? null;
  const snapshot = getGenRankData();
  const products = getProductsWithGenRank();
  const zero = getZeroMentionHighlights();
  const matrix = getCrossCompatibilityReport();
  const { summary } = snapshot;

  const primaryQuestionUrl =
    snapshot.questions[0]?.genrankQuestionUrl ?? "https://www.genrank.com/ko-kr/q/office-desk-best-general-3";
  const primaryCategoryUrl =
    snapshot.questions[0]?.genrankCategoryUrl ?? "https://www.genrank.com/ko-kr/c/office-desk";

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#191f28] overflow-x-clip">
      {/* Distinctive millimeter ruler top border */}
      <div className="w-full bg-[#191f28] overflow-hidden" aria-hidden="true">
        <svg viewBox="0 0 1040 14" className="w-full max-w-[1040px] mx-auto h-3.5 block" preserveAspectRatio="none">
          {Array.from({ length: 105 }).map((_, i) => (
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

      {/* Responsive header: compact on mobile, clean single-row on desktop */}
      <header className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-4 pb-3 sm:pt-5 sm:pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2.5">
            <span className="font-extrabold text-[#191f28] text-sm sm:text-base tracking-tight">고개 들어</span>
            <span className="hidden sm:inline text-xs text-[#8b95a1]">
              결제 전 책상 앞에서 3초 만에 확인하는 경추 하중 처방기
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <a
              href={primaryQuestionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tabular-nums rounded-full bg-white px-2.5 py-1 font-semibold text-[#4e5968] border border-[#e5e8eb] hover:text-[#191f28]"
            >
              GenRank {formatWeekKo(snapshot.latestWeek)} ↗
            </a>
            <a
              href="#matrix-heading"
              className="hidden sm:inline-flex rounded-full bg-[#fff0f1] px-2.5 py-1 font-bold text-[#f04452] hover:bg-[#ffe4e6] tabular-nums"
            >
              AI 조합 {matrix.riskPct}% 장착 위험 ↓
            </a>
          </div>
        </div>
        <h1 className="text-[19px] sm:text-[24px] lg:text-[26px] font-extrabold tracking-tight leading-snug text-[#191f28]">
          고개 30도면 목에 2L 생수 9병 — 내 목 각도로 AI 추천 모니터암·받침대 다시 고르기
        </h1>
      </header>

      <main className="max-w-[1040px] mx-auto px-4 sm:px-6 pb-24 lg:pb-16 space-y-6">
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
          <div role="status" className="rounded-2xl bg-white border border-[#e5e8eb] text-[#4e5968] px-4 py-3 text-xs font-medium flex items-center justify-between gap-2">
            <span>조건에 맞는 제품 자료가 없습니다. 필터를 초기화해 전체 처방을 확인하세요.</span>
            <Link href="/" className="shrink-0 text-[#191f28] underline underline-offset-4 font-bold">
              초기화
            </Link>
          </div>
        )}

        {/* 1. PRIMARY INTERACTIVE WORKSPACE (2-col on desktop, stacked on mobile) */}
        <DeskPostureApp snapshot={snapshot} products={products} matrix={matrix} demoMode={demoMode} />

        {/* 2. UNIQUE CROSS-COMPATIBILITY DISCOVERY: AI Top Monitors × AI Top Monitor Arms */}
        <section
          aria-labelledby="matrix-heading"
          className="rounded-3xl bg-white p-5 sm:p-6 shadow-[0_1px_4px_rgba(25,31,40,0.05)] border border-[#e5e8eb]/80 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#f04452] tabular-nums">
                이 서비스만의 교차 제원 발견 · {formatWeekKo(matrix.latestWeek)} ({matrix.weeksCount}주 누적 {summary.totalAnswers}편)
              </div>
              <h2 id="matrix-heading" className="text-lg sm:text-xl font-extrabold tracking-tight text-[#191f28] leading-snug">
                AI 1~3위 모니터 × AI 1~4위 모니터암을 같이 사면{" "}
                <span className="text-[#f04452] tabular-nums">
                  {matrix.totalPairs}조합 중 {matrix.riskPairs}개({matrix.riskPct}%)
                </span>
                가 장착 불가·처짐 위험
              </h2>
              <p className="text-xs text-[#4e5968] leading-relaxed">
                GenRank.com 상위 모니터 5종과 상위 모니터암 4종의 제조사 VESA·크기·내하중 75% 여유율을 교차 대조했습니다.
                작업용 상위{" "}
                <a
                  href={matrix.rows[0]?.genrankEntityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#191f28] underline underline-offset-4"
                >
                  Apple Studio Display({matrix.rows[0]?.genrankMentions}회) ↗
                </a>
                는 기본 스탠드 일체형이라 VESA 장착 자체가 불가하며, 사무용 1위{" "}
                <a
                  href={matrix.rows[1]?.genrankEntityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#191f28] underline underline-offset-4"
                >
                  한성 TFG32Q10P({matrix.rows[1]?.genrankMentions}회·32&quot;) ↗
                </a>
                를 인기 2위{" "}
                <a
                  href={matrix.arms[1]?.genrankEntityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#191f28] underline underline-offset-4"
                >
                  NB F80({matrix.arms[1]?.mentions}회·최대 30&quot;) ↗
                </a>
                에 걸면 크기 초과·처짐 위험이 발생합니다.
              </p>
            </div>
            <a
              href={primaryCategoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-xs font-semibold text-[#4e5968] underline underline-offset-4 hover:text-[#191f28]"
            >
              GenRank 오피스 데스크 카테고리 ↗
            </a>
          </div>

          <div className="-mx-2 px-2 overflow-x-auto">
            <table className="w-full min-w-[520px] text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e5e8eb] text-[#8b95a1]">
                  <th className="py-2.5 pr-3 text-left font-semibold">AI 추천 모니터 (GenRank 원문)</th>
                  {matrix.arms.map((arm) => (
                    <th key={arm.slug} className="py-2.5 px-2 text-center font-semibold">
                      <a
                        href={arm.genrankEntityUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#191f28] hover:underline underline-offset-2 block"
                      >
                        {arm.name.replace("카멜마운트 ", "")} ↗
                      </a>
                      <span className="text-[11px] text-[#8b95a1] font-normal tabular-nums">
                        {arm.mentions}회 · 최대 {arm.maxInches}&quot; / {arm.maxLoadKg}kg
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f4f6]">
                {matrix.rows.map((row) => (
                  <tr key={row.monitorName}>
                    <td className="py-3 pr-3 align-middle">
                      <a
                        href={row.genrankEntityUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#191f28] hover:underline underline-offset-2 block leading-tight"
                      >
                        {row.monitorName} ↗
                      </a>
                      <a
                        href={row.genrankQuestionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#8b95a1] hover:text-[#191f28] underline underline-offset-2 tabular-nums"
                      >
                        {row.genrankMentions}회 · {row.monitorSpec}
                      </a>
                    </td>
                    {row.cells.map((cell) => {
                      const cls =
                        cell.verdict === "incompatible"
                          ? "bg-[#fff0f1] text-[#f04452] font-bold"
                          : cell.verdict === "caution"
                            ? "bg-[#fef7e6] text-[#d97706] font-semibold"
                            : "bg-[#e8f7f1] text-[#03a66d] font-medium";
                      return (
                        <td key={cell.armSlug} className="py-2.5 px-1.5 text-center align-middle">
                          <Link
                            href={`/item/${cell.armSlug}`}
                            className={`inline-block rounded-lg px-2 py-1 tabular-nums leading-tight hover:opacity-85 ${cls}`}
                          >
                            {cell.reason}
                          </Link>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. COLLAPSIBLE EVIDENCE DRAWER (keeps first screen clean while preserving 100% SSR links & pages) */}
        <details className="rounded-3xl bg-white border border-[#e5e8eb] shadow-[0_1px_3px_rgba(25,31,40,0.04)] group">
          <summary className="px-5 sm:px-6 py-4 cursor-pointer list-none flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-[#191f28]">
                근거 자료 펼치기: GenRank {snapshot.questions.length}개 질문 원문 · 검산 제품 {products.length}종
              </h2>
              <p className="text-xs text-[#8b95a1] mt-0.5 tabular-nums">
                최근 {snapshot.weeks.length}주 실측 {summary.totalAnswers}편 중 책상 높이 언급 {zero.zeroDeskCount}편 ({formatWeekKo(snapshot.latestWeek)})
              </p>
            </div>
            <span className="shrink-0 rounded-xl bg-[#f4f5f7] px-3 py-1.5 text-xs font-semibold text-[#191f28] group-open:bg-[#191f28] group-open:text-white transition-colors">
              펼치기 / 접기
            </span>
          </summary>

          <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#f2f4f6] grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 7 GenRank questions with both internal SSR page and direct GenRank question URL */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#8b95a1] uppercase tracking-wider">
                수집한 GenRank.com 질문 ({snapshot.questions.length}개)
              </h3>
              <div className="divide-y divide-[#f2f4f6]">
                {snapshot.questions.map((q) => (
                  <div key={q.slug} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <Link
                        href={`/q/${q.slug}`}
                        className="font-semibold text-[#191f28] hover:underline underline-offset-4 block truncate"
                      >
                        {getQuestionDisplayTitle(q)}
                      </Link>
                      <a
                        href={q.genrankQuestionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#4e5968] underline underline-offset-2 hover:text-[#191f28] tabular-nums"
                      >
                        {q.stats.totalAnswers > 0
                          ? `GenRank 원문 ${q.stats.totalAnswers}편 (눈높이 ${q.stats.mentionsEyeLevel} · 책상높이 ${q.stats.mentionsDeskHeight}) ↗`
                          : "GenRank 질문 원문 (최신 주 집계 대기 중) ↗"}
                      </a>
                    </div>
                    <span className="shrink-0 text-[11px] text-[#8b95a1] tabular-nums">
                      {formatWeekKo(q.latestWeek)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 21 curated products with both internal /item/[slug] and direct GenRank brand URL */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-[#8b95a1] uppercase tracking-wider">
                제원 검산 제품 상세 ({products.length}종)
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {products.map((p) => (
                  <span
                    key={p.slug}
                    className="inline-flex items-center rounded-xl bg-[#f4f5f7] px-2.5 py-1.5 text-[11px] gap-1.5"
                  >
                    <Link href={`/item/${p.slug}`} className="font-semibold text-[#191f28] hover:underline underline-offset-4">
                      {p.name}
                    </Link>
                    <a
                      href={p.genrankEntityUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4e5968] hover:text-[#191f28] underline underline-offset-2 tabular-nums"
                    >
                      {p.genrankMentions4w > 0 ? `${p.genrankMentions4w}회↗` : "원문↗"}
                    </a>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </details>

        {/* Clean minimal footer with direct GenRank category link */}
        <footer className="px-1 pt-1 text-[11px] text-[#8b95a1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 leading-relaxed">
          <p>
            출처:{" "}
            <a
              href={primaryCategoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4e5968] underline underline-offset-4 font-medium"
            >
              GenRank.com 오피스 데스크
            </a>{" "}
            API v2 ({formatWeekKo(snapshot.latestWeek)} 포함 최근 {snapshot.weeks.length}주, {summary.totalAnswers}편).
          </p>
          <p>경추 하중 공식: Kenneth K. Hansraj (2014) · 제품 제원: 각 제조사 공개 제원표</p>
        </footer>
      </main>
    </div>
  );
}
