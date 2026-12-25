import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatWeekKo, getGenRankData, getQuestionBySlug } from "@/lib/genrank-data";

interface QuestionPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getGenRankData().questions.map((q) => ({ slug: q.slug }));
}

export async function generateMetadata({ params }: QuestionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);
  if (!q) return { title: "질문을 찾을 수 없습니다" };

  return {
    title: `${q.text} — AI 답변 ${q.stats.totalAnswers}편 목 각도·책상 높이 점검`,
    description: `GenRank.com ${formatWeekKo(q.latestWeek)} 포함 최근 ${q.stats.weeksCollected}주 AI 답변 ${q.stats.totalAnswers}편 중 눈높이 언급 ${q.stats.mentionsEyeLevel}편, 책상 높이 언급 ${q.stats.mentionsDeskHeight}편.`,
    alternates: {
      canonical: `/q/${q.slug}`,
    },
    openGraph: {
      title: `${q.text} | 고개 들어`,
      description: `AI 답변 ${q.stats.totalAnswers}편 중 책상 높이 ${q.stats.mentionsDeskHeight}편, 눈높이·거북목 ${q.stats.mentionsEyeLevel}편 언급.`,
      images: [{ url: `/q/${q.slug}/opengraph-image`, width: 1200, height: 630 }],
    },
  };
}

export default async function QuestionDetailPage({ params }: QuestionPageProps) {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);
  if (!q) notFound();

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#181816]">
      <header className="border-b border-[#181816] bg-[#fdfbf7]">
        <div className="max-w-4xl mx-auto px-4 py-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534a]">
            <Link href="/" className="underline underline-offset-4 font-semibold text-[#181816]">
              ← 고개 들어 (내 목 각도 측정)
            </Link>
            <span className="tabular-nums">측정 주: {formatWeekKo(q.latestWeek)}</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{q.text}</h1>
          <p className="text-xs text-[#57534a]">
            {q.categoryLabel} · 최근 {q.stats.weeksCollected}주 AI 답변 {q.stats.totalAnswers}편 분석 ·{" "}
            <a
              href={q.genrankQuestionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 text-[#181816] font-medium"
            >
              GenRank.com 질문 원문 보기
            </a>
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        {/* Blind-spot summary row */}
        <section className="grid grid-cols-2 sm:grid-cols-4 border border-[#181816] bg-[#fdfbf7] divide-y sm:divide-y-0 sm:divide-x divide-[#d7d0c2]">
          <div className="p-4">
            <div className="text-xs text-[#787368]">집계한 AI 답변</div>
            <div className="text-xl font-bold tabular-nums mt-1">{q.stats.totalAnswers}편</div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[#787368]">눈높이·거북목 언급</div>
            <div className="text-xl font-bold tabular-nums mt-1 text-[#c63b29]">
              {q.stats.mentionsEyeLevel}편
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[#787368]">책상 높이 언급</div>
            <div className="text-xl font-bold tabular-nums mt-1 text-[#c63b29]">
              {q.stats.mentionsDeskHeight}편
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[#787368]">내하중·처짐 언급</div>
            <div className="text-xl font-bold tabular-nums mt-1">{q.stats.mentionsLoadMargin}편</div>
          </div>
        </section>

        {/* Top recommended entities */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold border-b border-[#181816] pb-2">
            최근 {q.stats.weeksCollected}주 AI가 가장 많이 권한 제품
          </h2>
          <div className="border border-[#d7d0c2] bg-[#fdfbf7] divide-y divide-[#ede8dc]">
            {q.topEntities.slice(0, 10).map((e, idx) => (
              <div key={e.id || e.name} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-[#787368] tabular-nums font-semibold">{idx + 1}.</span>
                  <span className="font-semibold text-[#181816]">{e.name}</span>
                </div>
                <div className="flex items-center gap-3 tabular-nums text-[#57534a]">
                  <span>4주 언급 {e.mentions}회 (최고 {e.bestRank}위)</span>
                  <a
                    href={`https://www.genrank.com/ko-kr/e/${encodeURIComponent(e.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 text-[#181816]"
                  >
                    GenRank
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Latest week AI answers */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold border-b border-[#181816] pb-2">
            이번 주 ({formatWeekKo(q.latestWeek)}) AI별 답변 점검
          </h2>
          <div className="space-y-3">
            {q.latestResponses.map((r, i) => (
              <article key={`${r.modelId}-${i}`} className="border border-[#d7d0c2] bg-[#fdfbf7] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm text-[#181816]">{r.modelName}</strong>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`px-2 py-0.5 border ${
                        r.flags.mentionsEyeLevel
                          ? "border-[#1c6b48] bg-[#e7f3ec] text-[#1c6b48]"
                          : "border-[#c63b29] bg-[#faecea] text-[#c63b29]"
                      }`}
                    >
                      눈높이 {r.flags.mentionsEyeLevel ? "언급" : "누락"}
                    </span>
                    <span
                      className={`px-2 py-0.5 border ${
                        r.flags.mentionsDeskHeight
                          ? "border-[#1c6b48] bg-[#e7f3ec] text-[#1c6b48]"
                          : "border-[#c63b29] bg-[#faecea] text-[#c63b29]"
                      }`}
                    >
                      책상높이 {r.flags.mentionsDeskHeight ? "언급" : "누락"}
                    </span>
                  </div>
                </div>
                <p className="text-[#57534a] leading-relaxed">{r.excerpt}</p>
                {r.topEntities.length > 0 && (
                  <p className="text-[11px] text-[#787368]">
                    추천 언급: {r.topEntities.join(", ")}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
