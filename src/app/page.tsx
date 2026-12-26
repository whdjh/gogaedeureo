import Link from "next/link";
import { formatWeekKo, getGenRankData } from "@/lib/genrank-data";
import { getProductsWithGenRank, getZeroMentionHighlights } from "@/lib/products";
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

      {/* Clean mobile-first header */}
      <header className="max-w-[580px] mx-auto px-4 pt-6 pb-4">
        <div className="flex items-center justify-between text-xs text-[#8b95a1] mb-2">
          <span className="font-bold text-[#191f28] text-sm tracking-tight">고개 들어</span>
          <span className="tabular-nums rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#4e5968] border border-[#e5e8eb]">
            {formatWeekKo(snapshot.latestWeek)} 측정
          </span>
        </div>
        <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-snug text-[#191f28]">
          AI가 권한 모니터암·받침대·독서대,
          <br />
          내 목 각도와 책상 높이로 다시 고릅니다
        </h1>

        {/* High-impact concrete AI mismatch discovery right in header */}
        <div className="mt-3 rounded-2xl bg-[#191f28] text-white px-4 py-3.5 space-y-1.5 text-xs leading-relaxed">
          <div className="font-bold text-[#ff6b78]">
            AI 1위끼리 같이 사면 안 맞습니다 — 9주 397편 실측 발견
          </div>
          <p className="text-[#d1d6db]">
            AI가 권한 사무용 모니터 1위(<strong className="text-white">한성 32인치 · 6.8kg</strong>)를 가성비 모니터암 상위권(
            <strong className="text-white">NB F80 · 최대 30인치</strong>)에 걸면 <strong className="text-[#ff6b78]">지원 크기 초과·처짐 위험</strong>입니다.
            그런데 모니터암·노트북·작업용 모니터 AI 답 <strong className="text-white tabular-nums">{zero.zeroDeskAnswers}편 중 책상 높이 언급은 {zero.zeroDeskCount}편</strong>,
            노트북 <strong className="text-white tabular-nums">{zero.laptopTotal}편 중 눈높이·거북목 언급도 {zero.laptopEye}편</strong>뿐이었습니다.{" "}
            <a
              href="https://www.genrank.com/ko-kr/q/office-desk-best-general-3"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#34d399] underline underline-offset-4 font-semibold whitespace-nowrap"
            >
              GenRank 질문 원문 ↗
            </a>
          </p>
        </div>
      </header>

      <main className="max-w-[580px] mx-auto px-4 pb-12 space-y-6">
        {/* Server-rendered error / slow / API fallback banners (explicitly visible in SSR) */}
        {demoMode === "slow" && (
          <div role="status" className="rounded-2xl bg-[#fef7e6] text-[#92400e] px-4 py-3 text-xs font-medium">
            응답이 3초를 넘고 있습니다. 지난 측정 주({formatWeekKo(snapshot.latestWeek)}) 저장 자료로 먼저 화면을 엽니다.
          </div>
        )}
        {demoMode === "api" && (
          <div role="alert" className="rounded-2xl bg-[#fff0f1] text-[#c81e2b] px-4 py-3 text-xs font-medium">
            새 측정 주 자료를 불러오지 못했습니다(GenRank API 일시 오류). 저장된 {formatWeekKo(snapshot.latestWeek)} 스냅샷으로 계산을 이어갑니다.
          </div>
        )}
        {snapshot.questions.length === 0 && (
          <div role="alert" className="rounded-2xl bg-[#fff0f1] text-[#c81e2b] px-4 py-3 text-xs font-medium">
            저장된 GenRank.com 측정 자료가 비어 있습니다. 잠시 후 다시 시도하거나 주간 갱신을 실행해 주세요.
          </div>
        )}

        <DeskPostureApp snapshot={snapshot} products={products} demoMode={demoMode} />

        {/* Clean visual GenRank finding card */}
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
              특히 모니터암({zero.armTotal}편)·노트북({zero.laptopTotal}편)·작업용 모니터({zero.proMonTotal}편) 답변{" "}
              <strong className="text-[#191f28] tabular-nums">{zero.zeroDeskAnswers}편</strong> 가운데 책상 높이를 적은 답은{" "}
              <strong className="text-[#f04452] tabular-nums">{zero.zeroDeskCount}편</strong>이었습니다.
            </p>
          </div>

          {/* 3 clean horizontal bars */}
          <div className="space-y-3 text-xs">
            {[
              { label: "책상 높이 · 좌판 높이 언급", count: summary.mentionsDeskHeight, pct: pctDesk, color: "bg-[#f04452]" },
              { label: "내하중 여유율 · 처짐 언급", count: summary.mentionsLoadMargin, pct: pctLoad, color: "bg-[#d97706]" },
              { label: "눈높이 · 거북목 언급", count: summary.mentionsEyeLevel, pct: pctEye, color: "bg-[#191f28]" },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-[#4e5968]">{bar.label}</span>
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

          {/* Clean tappable question list with explicit GenRank question links */}
          <div className="divide-y divide-[#f2f4f6] pt-1">
            {snapshot.questions.map((q) => (
              <div key={q.slug} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/q/${q.slug}`}
                    className="text-xs sm:text-sm font-semibold text-[#191f28] hover:underline underline-offset-4 block truncate"
                  >
                    {q.text}
                  </Link>
                  <div className="text-[11px] text-[#8b95a1] mt-0.5 tabular-nums">
                    {q.categoryLabel} ({formatWeekKo(q.latestWeek)}) · {q.stats.totalAnswers}편 중 눈높이{" "}
                    {q.stats.mentionsEyeLevel}편 · 책상높이 {q.stats.mentionsDeskHeight}편
                  </div>
                </div>
                <a
                  href={q.genrankQuestionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-[11px] font-semibold text-[#4e5968] hover:text-[#191f28] underline underline-offset-4"
                >
                  GenRank 질문 원문 ↗
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* SSR-crawlable index of curated products */}
        <section aria-label="검산한 AI 추천 제품 전체" className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <h2 className="font-bold text-[#191f28]">제원 검산 제품 전체 ({products.length}종)</h2>
            <span className="text-[#8b95a1]">상세 제원 · 내하중 판정</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {products.map((p) => (
              <Link
                key={p.slug}
                href={`/item/${p.slug}`}
                className="rounded-xl bg-[#f4f5f7] px-2.5 py-1.5 text-[11px] font-medium text-[#4e5968] hover:bg-[#e5e8eb] hover:text-[#191f28] transition-colors"
              >
                {p.name}
              </Link>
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
