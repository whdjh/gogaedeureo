import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatWeekKo, getGenRankData, getQuestionBySlug, getQuestionDisplayTitle } from "@/lib/genrank-data";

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

  const displayTitle = getQuestionDisplayTitle(q);
  const desc =
    q.stats.totalAnswers > 0
      ? `GenRank.com ${formatWeekKo(q.latestWeek)} 포함 최근 ${q.stats.weeksCollected}주 AI 답변 ${q.stats.totalAnswers}편 중 눈높이 언급 ${q.stats.mentionsEyeLevel}편, 책상 높이 언급 ${q.stats.mentionsDeskHeight}편.`
      : `GenRank.com ${formatWeekKo(q.latestWeek)} 기준 집계 대기 중인 질문입니다. GenRank.com 원문에서 추천 기록과 목 각도·책상 높이 점검 기준을 확인합니다.`;

  return {
    title:
      q.stats.totalAnswers > 0
        ? `${displayTitle} — AI 답변 ${q.stats.totalAnswers}편 목 각도·책상 높이 점검`
        : `${displayTitle} — 목 각도·책상 높이 점검`,
    description: desc,
    alternates: { canonical: `/q/${q.slug}` },
    openGraph: {
      title: `${displayTitle} | 고개 들어`,
      description: desc,
      url: `/q/${q.slug}`,
      type: "article",
      locale: "ko_KR",
      siteName: "고개 들어",
      images: [{ url: `/q/${q.slug}/opengraph-image`, width: 1200, height: 630, alt: displayTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${displayTitle} | 고개 들어`,
      description: desc,
      images: [`/q/${q.slug}/opengraph-image`],
    },
  };
}

export default async function QuestionDetailPage({ params }: QuestionPageProps) {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);
  if (!q) notFound();

  const displayTitle = getQuestionDisplayTitle(q);

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#191f28]">
      <header className="max-w-[580px] mx-auto px-4 pt-6 pb-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-[#8b95a1]">
          <Link href="/" className="font-semibold text-[#191f28] hover:underline underline-offset-4">
            ← 고개 들어
          </Link>
          <a
            href={q.genrankQuestionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tabular-nums rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4e5968] border border-[#e5e8eb] hover:text-[#191f28]"
          >
            GenRank {formatWeekKo(q.latestWeek)} ↗
          </a>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">{displayTitle}</h1>
        <p className="text-xs text-[#4e5968]">
          <a
            href={q.genrankCategoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-[#191f28]"
          >
            {q.categoryLabel} ↗
          </a>{" "}
          ·{" "}
          {q.stats.totalAnswers > 0
            ? `최근 ${q.stats.weeksCollected}주 AI 답변 ${q.stats.totalAnswers}편`
            : "최신 측정 주 집계 대기 중"}{" "}
          ·{" "}
          <a
            href={q.genrankQuestionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#191f28] font-semibold underline underline-offset-4"
          >
            GenRank.com 질문 원문 ↗
          </a>
        </p>
      </header>

      <main className="max-w-[580px] mx-auto px-4 pb-12 space-y-5">
        {/* Blind-spot summary */}
        <section className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#f8f9fb] p-3.5">
            <div className="text-[11px] text-[#8b95a1]">집계 답변</div>
            <div className="text-xl font-extrabold tabular-nums mt-0.5">{q.stats.totalAnswers}편</div>
          </div>
          <div className="rounded-2xl bg-[#fff0f1] p-3.5">
            <div className="text-[11px] text-[#f04452]">책상 높이</div>
            <div className="text-xl font-extrabold tabular-nums mt-0.5 text-[#f04452]">{q.stats.mentionsDeskHeight}편</div>
          </div>
          <div className="rounded-2xl bg-[#f8f9fb] p-3.5">
            <div className="text-[11px] text-[#8b95a1]">눈높이·거북목</div>
            <div className="text-xl font-extrabold tabular-nums mt-0.5">{q.stats.mentionsEyeLevel}편</div>
          </div>
          <div className="rounded-2xl bg-[#f8f9fb] p-3.5">
            <div className="text-[11px] text-[#8b95a1]">내하중·처짐</div>
            <div className="text-xl font-extrabold tabular-nums mt-0.5">{q.stats.mentionsLoadMargin}편</div>
          </div>
        </section>

        {/* Top recommended products */}
        <section className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-3">
          <h2 className="text-sm font-bold">최근 {q.stats.weeksCollected}주 AI가 많이 권한 제품</h2>
          {q.topEntities.length === 0 ? (
            <p className="text-xs text-[#8b95a1] py-2">
              최근 측정 주에 집계된 AI 추천 제품이 아직 없습니다. GenRank.com 원문 페이지에서 이전 주 기록을 확인해 보세요.
            </p>
          ) : (
            <div className="divide-y divide-[#f2f4f6]">
              {q.topEntities.slice(0, 10).map((e, idx) => (
                <div key={e.id || e.name} className="py-3 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-[#8b95a1] tabular-nums font-bold">{idx + 1}</span>
                    <span className="font-semibold text-[#191f28] truncate">{e.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 tabular-nums text-[#8b95a1]">
                    <span>{e.mentions}회</span>
                    <a
                      href={`https://www.genrank.com/ko-kr/e/${encodeURIComponent(e.slug)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4e5968] hover:text-[#191f28] font-medium"
                    >
                      GenRank ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Latest week AI answers */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold px-1">이번 주 ({formatWeekKo(q.latestWeek)}) AI별 답변 점검</h2>
          {q.latestResponses.length === 0 ? (
            <div className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] text-xs text-[#4e5968]">
              이번 측정 주({formatWeekKo(q.latestWeek)})에 수집된 AI 답변이 없습니다.{" "}
              <Link href="/" className="font-semibold text-[#191f28] underline underline-offset-4">
                전체 처방 화면으로 돌아가기
              </Link>
            </div>
          ) : (
            q.latestResponses.map((r, i) => (
              <article
                key={`${r.modelId}-${i}`}
                className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm font-bold text-[#191f28]">{r.modelName}</strong>
                  <div className="flex gap-1.5 text-[11px] font-semibold">
                    <span
                      className={`rounded-lg px-2 py-0.5 ${
                        r.flags.mentionsEyeLevel ? "bg-[#e8f7f1] text-[#03a66d]" : "bg-[#fff0f1] text-[#f04452]"
                      }`}
                    >
                      눈높이 {r.flags.mentionsEyeLevel ? "언급" : "누락"}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-0.5 ${
                        r.flags.mentionsDeskHeight ? "bg-[#e8f7f1] text-[#03a66d]" : "bg-[#fff0f1] text-[#f04452]"
                      }`}
                    >
                      책상높이 {r.flags.mentionsDeskHeight ? "언급" : "누락"}
                    </span>
                  </div>
                </div>
                <p className="text-[#4e5968] leading-relaxed">{r.excerpt}</p>
                {r.topEntities.length > 0 && (
                  <p className="text-[11px] text-[#8b95a1]">추천 언급: {r.topEntities.join(", ")}</p>
                )}
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
