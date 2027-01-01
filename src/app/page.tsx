import Link from "next/link";
import { formatWeekKo, getGenRankData, getQuestionDisplayTitle } from "@/lib/genrank-data";
import {
  getCrossCompatibilityReport,
  getDataDiscoveries,
  getGenRankBlindSpotReport,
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
  const blindSpot = getGenRankBlindSpotReport();
  const discoveries = getDataDiscoveries().filter((d) => d.id !== "compat-trap");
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
              href="#blindspot-heading"
              className="hidden sm:inline-flex rounded-full bg-[#fff0f1] px-2.5 py-1 font-bold text-[#f04452] hover:bg-[#ffe4e6] tabular-nums"
            >
              AI {blindSpot.totalAnswers}편 중 책상높이 {blindSpot.deskHeightOmissionPct}% 누락 ↓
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

        {/* 2. HEADLINE GENRANK DATA DISCOVERY: 370 AI Answers Blind-Spot Audit */}
        <section
          aria-labelledby="blindspot-heading"
          className="rounded-3xl bg-white p-4 sm:p-6 shadow-[0_1px_4px_rgba(25,31,40,0.05)] border border-[#e5e8eb]/80 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#f04452] tabular-nums">
                GenRank {blindSpot.totalAnswers}편 전수 분석 발견 · {formatWeekKo(blindSpot.latestWeek)} ({blindSpot.weeksCount}주 실측)
              </div>
              <h2 id="blindspot-heading" className="text-[18px] sm:text-xl font-extrabold tracking-tight text-[#191f28] leading-snug">
                AI 추천 {blindSpot.totalAnswers}편 중{" "}
                <span className="text-[#f04452] tabular-nums">
                  {blindSpot.deskHeightOmissionPct}%({blindSpot.deskHeightOmitted}편)
                </span>
                가 &lsquo;책상 높이&rsquo;를 한 번도 묻지 않았다
              </h2>
              <p className="text-xs text-[#4e5968] leading-relaxed">
                최근 {blindSpot.weeksCount}주간 6개 AI 모델의 데스크 제품 추천 원문 {blindSpot.totalAnswers}편을 전수 분석한 결과,
                모니터암·작업용 모니터·대학생 노트북 {blindSpot.zeroDeskSubsetAnswers}편 중 책상 높이를 언급한 답변은{" "}
                <strong className="text-[#191f28] tabular-nums">{blindSpot.zeroDeskSubsetMentions}편(0%)</strong>이었습니다.
              </p>
            </div>
            <a
              href={primaryCategoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-xs font-semibold text-[#4e5968] underline underline-offset-4 hover:text-[#191f28]"
            >
              GenRank 오피스 데스크 ↗
            </a>
          </div>

          {/* Two news-worthy GenRank paradox cards with real AI quotes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {discoveries.map((d) => (
              <article
                key={d.id}
                className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb]/80 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#f04452]">{d.tag}</span>
                    <span className="rounded-full bg-white border border-[#e5e8eb] px-2.5 py-0.5 text-[11px] font-extrabold text-[#191f28] tabular-nums">
                      {d.metric}
                    </span>
                  </div>
                  <h3 className="text-[14px] sm:text-[15px] font-extrabold text-[#191f28] leading-snug tracking-tight">
                    {d.headline}
                  </h3>
                  <p className="text-xs text-[#4e5968] leading-relaxed">{d.summary}</p>
                  {d.quoteExcerpt && (
                    <p className="rounded-xl bg-white border border-[#e5e8eb]/70 px-3 py-2 text-[11px] text-[#4e5968] leading-relaxed">
                      <strong className="text-[#191f28]">{d.quoteModel}:</strong> &ldquo;{d.quoteExcerpt}&rdquo;
                    </p>
                  )}
                </div>
                <div className="pt-2 border-t border-[#e5e8eb]/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <a
                    href={d.primaryLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#191f28] underline underline-offset-4"
                  >
                    {d.primaryLinkLabel}
                  </a>
                  <a
                    href={d.secondaryLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#4e5968] underline underline-offset-4 hover:text-[#191f28]"
                  >
                    {d.secondaryLinkLabel}
                  </a>
                </div>
              </article>
            ))}
          </div>

          {/* Per-category blind-spot bar breakdown (native mobile & desktop layout, zero horizontal scroll) */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#191f28]">카테고리별 AI 눈높이 · 책상 높이 언급률</span>
              <span className="text-[11px] text-[#8b95a1] tabular-nums">
                {formatWeekKo(blindSpot.latestWeek)} 기준 · 각 질문 원문 클릭 가능
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {blindSpot.categories.map((cat) => (
                <div
                  key={cat.slug}
                  className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb]/80 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/q/${cat.slug}`}
                      className="text-xs font-extrabold text-[#191f28] hover:underline underline-offset-4 truncate"
                    >
                      {cat.label}
                    </Link>
                    <a
                      href={cat.genrankQuestionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-[11px] font-semibold text-[#4e5968] hover:text-[#191f28] underline underline-offset-2 tabular-nums"
                    >
                      {cat.totalAnswers}편 ↗
                    </a>
                  </div>

                  <div className="space-y-1.5 text-[11px] tabular-nums">
                    <div>
                      <div className="flex justify-between mb-0.5">
                        <span className="text-[#4e5968]">눈높이 언급</span>
                        <span className={cat.eyeLevelPct === 0 ? "font-bold text-[#f04452]" : "font-bold text-[#191f28]"}>
                          {cat.eyeLevelPct}% ({cat.eyeLevelCount}/{cat.totalAnswers})
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#e5e8eb] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.eyeLevelPct === 0 ? "bg-[#f04452]" : "bg-[#03a66d]"}`}
                          style={{ width: `${Math.max(cat.eyeLevelPct, cat.eyeLevelPct === 0 ? 4 : 6)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-0.5">
                        <span className="text-[#4e5968]">책상 높이 언급</span>
                        <span className={cat.deskHeightCount === 0 ? "font-bold text-[#f04452]" : "font-bold text-[#191f28]"}>
                          {cat.deskHeightPct}% ({cat.deskHeightCount}/{cat.totalAnswers})
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#e5e8eb] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.deskHeightCount === 0 ? "bg-[#f04452]" : "bg-[#191f28]"}`}
                          style={{ width: `${Math.max(cat.deskHeightPct, cat.deskHeightCount === 0 ? 4 : 6)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. PRACTICAL CROSS-COMPATIBILITY CHECK: Mobile Card View + Desktop Matrix Table */}
        <section
          aria-labelledby="matrix-heading"
          className="rounded-3xl bg-white p-4 sm:p-6 shadow-[0_1px_4px_rgba(25,31,40,0.05)] border border-[#e5e8eb]/80 space-y-4"
        >
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#4e5968] tabular-nums">
              결제 전 실전 장착 검산 · {formatWeekKo(matrix.latestWeek)}
            </div>
            <h2 id="matrix-heading" className="text-[17px] sm:text-xl font-extrabold tracking-tight text-[#191f28] leading-snug">
              AI 상위 모니터 × 상위 모니터암{" "}
              <span className="text-[#f04452] tabular-nums">
                {matrix.totalPairs}조합 중 {matrix.riskPairs}개({matrix.riskPct}%)
              </span>
              는 장착 불가·처짐 위험
            </h2>
            <p className="text-xs text-[#4e5968] leading-relaxed">
              GenRank 상위 모니터 5종과 모니터암 4종의 VESA·최대 인치·내하중 75% 여유율을 교차 검산했습니다.
            </p>
          </div>

          {/* Mobile-native card grid (zero horizontal table scroll on phones) */}
          <div className="sm:hidden space-y-3">
            {matrix.rows.map((row) => (
              <div
                key={row.monitorName}
                className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb]/80 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={row.genrankEntityUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-extrabold text-[#191f28] underline underline-offset-2 block truncate"
                    >
                      {row.monitorName} ↗
                    </a>
                    <span className="text-[11px] text-[#8b95a1] tabular-nums">
                      AI {row.genrankMentions}회 · {row.monitorSpec}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {row.cells.map((cell) => {
                    const cls =
                      cell.verdict === "incompatible"
                        ? "bg-[#fff0f1] text-[#f04452]"
                        : cell.verdict === "caution"
                          ? "bg-[#fef7e6] text-[#d97706]"
                          : "bg-[#e8f7f1] text-[#03a66d]";
                    return (
                      <Link
                        key={cell.armSlug}
                        href={`/item/${cell.armSlug}`}
                        className="rounded-xl bg-white border border-[#e5e8eb]/80 px-2.5 py-2 flex flex-col gap-0.5 hover:border-[#b0b8c1]"
                      >
                        <span className="text-[11px] font-bold text-[#191f28] truncate">
                          {cell.armName.replace("카멜마운트 ", "")}
                        </span>
                        <span className={`self-start rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${cls}`}>
                          {cell.reason}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop 20-pair comparison table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-xs border-collapse">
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
