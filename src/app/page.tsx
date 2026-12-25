import Link from "next/link";
import { formatWeekKo, getGenRankData } from "@/lib/genrank-data";
import { getProductsWithGenRank } from "@/lib/products";
import { DeskPostureApp } from "@/components/DeskPostureApp";

interface HomePageProps {
  searchParams: Promise<{ demo?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const demoMode = params?.demo ?? null;
  const snapshot = getGenRankData();
  const products = getProductsWithGenRank();
  const { summary } = snapshot;

  const pctDesk = Math.round((summary.mentionsDeskHeight / Math.max(1, summary.totalAnswers)) * 100);
  const pctLoad = Math.round((summary.mentionsLoadMargin / Math.max(1, summary.totalAnswers)) * 100);
  const pctEye = Math.round((summary.mentionsEyeLevel / Math.max(1, summary.totalAnswers)) * 100);

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#181816]">
      {/* Header */}
      <header className="drafting-grid border-b border-[#181816]">
        <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534a] mb-3">
            <span className="font-semibold tracking-tight text-[#181816]">고개 들어 · 내 목 각도 × 책상 높이 검산</span>
            <span className="tabular-nums">
              측정 주: {formatWeekKo(snapshot.latestWeek)} (최근 {snapshot.weeks.length}주 집계)
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-snug text-[#181816]">
            AI가 권한 모니터암·독서대·모니터,
            <br className="hidden sm:inline" /> 내 목 각도와 책상 높이로 다시 고릅니다.
          </h1>
          <p className="mt-2.5 text-sm text-[#57534a] max-w-2xl leading-relaxed">
            목이 아파서 결제하기 직전, 전면 카메라로 지금 목 꺾임 각도와 경추 하중(kg)을 재고 책상 높이·화면 크기·내하중 여유율·가성비를 한 번에 맞춰 봅니다.
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-10">
        {/* Interactive Posture Meter & Desk Optimizer */}
        <DeskPostureApp snapshot={snapshot} products={products} demoMode={demoMode} />

        {/* STEP 3: Real GenRank Data Finding (Server-rendered HTML for SEO & Judges) */}
        <section aria-labelledby="finding-heading" className="space-y-4 pt-4 border-t border-[#181816]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="finding-heading" className="text-base font-bold tracking-tight text-[#181816]">
              3. 데이터에서 찾은 빈틈 — AI 답변 {summary.totalAnswers}편을 직접 세어 보니
            </h2>
            <span className="text-xs text-[#57534a] tabular-nums">
              {snapshot.weeks[snapshot.weeks.length - 1]} ~ {snapshot.latestWeek} ({snapshot.weeks.length}주)
            </span>
          </div>

          <p className="text-sm text-[#57534a] leading-relaxed">
            모니터암·독서대·사무용 모니터·작업용 모니터·사무용 의자·노트북 6개 질문에 대한 최근 {snapshot.weeks.length}주 AI 답변{" "}
            <strong className="text-[#181816] tabular-nums">{summary.totalAnswers}편</strong>을 규칙으로 집계한 결과,
            정작 거북목을 결정하는 <strong className="text-[#c63b29]">책상 높이를 언급한 답은 {summary.mentionsDeskHeight}편({pctDesk}%)</strong>,
            오래 쓰기 위한 <strong className="text-[#c63b29]">내하중 여유율·처짐을 짚은 답은 {summary.mentionsLoadMargin}편({pctLoad}%)</strong>,
            <strong className="text-[#181816]"> 눈높이·거북목을 말한 답은 {summary.mentionsEyeLevel}편({pctEye}%)</strong>에 그쳤습니다.
          </p>

          {/* Question-by-question table with direct GenRank.com links */}
          <div className="overflow-x-auto border border-[#d7d0c2] bg-[#fdfbf7]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#181816] bg-[#ede8dc]/70 text-[#181816]">
                  <th className="py-2.5 px-3 font-semibold">질문 (상세 분석)</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right tabular-nums">답변 수</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right tabular-nums">눈높이·거북목</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right tabular-nums">책상 높이</th>
                  <th className="py-2.5 px-2.5 font-semibold text-right tabular-nums">내하중·처짐</th>
                  <th className="py-2.5 px-3 font-semibold text-right">원문 출처</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.questions.map((q) => (
                  <tr key={q.slug} className="border-b border-[#ede8dc] last:border-b-0">
                    <td className="py-2.5 px-3">
                      <Link
                        href={`/q/${q.slug}`}
                        className="font-semibold text-[#181816] underline underline-offset-4 hover:text-[#c63b29]"
                      >
                        {q.text}
                      </Link>
                      <div className="text-[11px] text-[#787368] mt-0.5">
                        {q.categoryLabel} · {formatWeekKo(q.latestWeek)}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums font-medium">{q.stats.totalAnswers}편</td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums">
                      <span className={q.stats.mentionsEyeLevel <= 2 ? "font-bold text-[#c63b29]" : ""}>
                        {q.stats.mentionsEyeLevel}편
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums">
                      <span className={q.stats.mentionsDeskHeight === 0 ? "font-bold text-[#c63b29]" : ""}>
                        {q.stats.mentionsDeskHeight}편
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right tabular-nums">{q.stats.mentionsLoadMargin}편</td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <a
                        href={q.genrankQuestionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#57534a] underline underline-offset-4 hover:text-[#181816]"
                      >
                        GenRank.com
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Methodology & Source Attribution */}
        <footer className="border-t border-[#d7d0c2] pt-6 pb-10 text-xs text-[#57534a] space-y-2 leading-relaxed">
          <p>
            <strong className="text-[#181816]">출처:</strong>{" "}
            <a
              href="https://www.genrank.com/ko-kr"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 text-[#181816]"
            >
              GenRank.com
            </a>{" "}
            API v2 ({formatWeekKo(snapshot.latestWeek)} 측정 포함 최근 {snapshot.weeks.length}주 응답 {summary.totalAnswers}편).
          </p>
          <p>
            <strong className="text-[#181816]">경추 하중 계산 근거:</strong> Kenneth K. Hansraj (2014),{" "}
            <em>Assessment of stresses in the cervical spine caused by posture and position of the head</em>, Surgical
            Technology International 25:277–279 (0°=4.5kg, 15°=12.2kg, 30°=18.1kg, 45°=22.2kg, 60°=27.2kg).
          </p>
          <p>
            제품의 높이 조절 범위·최대 하중·보증기간은 각 제조사 공개 제원 기준이며, 실제 책상 상판 두께와 VESA 규격은 구매 전 다시 확인해 주세요.
          </p>
        </footer>
      </main>
    </div>
  );
}
