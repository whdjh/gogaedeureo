import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CURATED_PRODUCTS, getProductBySlug, getProductsWithGenRank } from "@/lib/products";
import { SCREEN_DEVICES, evaluateLoadDurability, formatKrw } from "@/lib/ergonomics";
import { formatWeekKo, getGenRankData, getQuestionBySlug } from "@/lib/genrank-data";

interface ItemPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return CURATED_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: ItemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "제품을 찾을 수 없습니다" };

  const desc = `${product.name}(${formatKrw(product.priceKrw)}, 보증 ${product.warrantyYears}년)의 최대 상승 +${product.maxLiftCm}cm, 내하중 여유율, GenRank.com AI 추천 근거를 확인합니다.`;

  return {
    title: `${product.name} — 눈높이·내하중·가성비 검산`,
    description: desc,
    alternates: { canonical: `/item/${product.slug}` },
    openGraph: {
      title: `${product.name} | 고개 들어`,
      description: `${product.ergonomicsNote} ${product.durabilityNote}`,
      url: `/item/${product.slug}`,
      type: "article",
      locale: "ko_KR",
      siteName: "고개 들어",
      images: [{ url: `/item/${product.slug}/opengraph-image`, width: 1200, height: 630, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | 고개 들어`,
      description: desc,
      images: [`/item/${product.slug}/opengraph-image`],
    },
  };
}

export default async function ItemDetailPage({ params }: ItemPageProps) {
  const { slug } = await params;
  const all = getProductsWithGenRank();
  const product = all.find((p) => p.slug === slug);
  if (!product) notFound();

  const snapshot = getGenRankData();
  const question = getQuestionBySlug(product.questionSlug);
  const yearlyCost = Math.round(product.priceKrw / Math.max(1, product.warrantyYears));

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#191f28]">
      <header className="max-w-[580px] mx-auto px-4 pt-6 pb-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-[#8b95a1]">
          <Link href="/" className="font-semibold text-[#191f28] hover:underline underline-offset-4">
            ← 고개 들어
          </Link>
          <a
            href={product.genrankEntityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tabular-nums rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4e5968] border border-[#e5e8eb] hover:text-[#191f28]"
          >
            GenRank {formatWeekKo(product.genrankLatestWeek || snapshot.latestWeek)} ↗
          </a>
        </div>
        <div className="text-xs font-medium text-[#8b95a1]">
          {product.categoryLabel} · {product.brand}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">{product.name}</h1>
        <p className="text-xs text-[#4e5968]">
          {product.genrankMentions4w > 0 ? (
            <>
              GenRank.com 최근 {product.genrankWeeksCollected}주 AI 언급{" "}
              <strong className="text-[#191f28] tabular-nums">{product.genrankMentions4w}회</strong>
              {product.genrankBestRank ? ` (최고 ${product.genrankBestRank}위)` : ""}
            </>
          ) : (
            <>GenRank.com 최신 측정 주 집계 대기 중</>
          )}{" "}
          ·{" "}
          <a
            href={product.genrankEntityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#191f28] font-semibold underline underline-offset-4"
          >
            GenRank.com 브랜드 ↗
          </a>
        </p>
      </header>

      <main className="max-w-[580px] mx-auto px-4 pb-12 space-y-5">
        {/* Direct shopping action */}
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(product.searchQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[48px] rounded-2xl bg-[#03a66d] text-white text-sm font-bold flex items-center justify-center hover:bg-[#028c5c] transition-colors"
          >
            네이버 쇼핑에서 가격·재고 확인 ↗
          </a>
          <a
            href={product.genrankEntityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5e8eb] text-[#191f28] text-xs font-semibold flex items-center justify-center hover:bg-[#f2f4f6]"
          >
            GenRank 브랜드 ↗
          </a>
        </div>

        {/* Spec card */}
        <section className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-3">
          <h2 className="text-sm font-bold">핵심 제원</h2>
          <dl className="divide-y divide-[#f2f4f6] text-xs">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#8b95a1]">참고 가격</dt>
              <dd className="font-bold tabular-nums">{formatKrw(product.priceKrw)}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#8b95a1]">보증 기간 · 연 환산</dt>
              <dd className="font-semibold tabular-nums">
                {product.warrantyYears}년 (연 {formatKrw(yearlyCost)})
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#8b95a1]">최대 높이 상승</dt>
              <dd className="font-bold tabular-nums text-[#03a66d]">+{product.maxLiftCm}cm</dd>
            </div>
            {product.maxLoadKg && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#8b95a1]">지지 하중 범위</dt>
                <dd className="font-semibold tabular-nums">
                  {product.minLoadKg ?? 0}kg ~ {product.maxLoadKg}kg
                </dd>
              </div>
            )}
            {product.springType && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#8b95a1]">지지 구조</dt>
                <dd className="font-semibold">{product.springType}</dd>
              </div>
            )}
            {product.deskClampRangeMm && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#8b95a1]">책상 상판 두께</dt>
                <dd className="font-semibold tabular-nums">
                  {product.deskClampRangeMm[0]}mm ~ {product.deskClampRangeMm[1]}mm
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Notes + real GenRank quote */}
        <section className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-2.5">
          <h2 className="text-sm font-bold">눈높이 · 내구 체크</h2>
          <p className="text-xs text-[#4e5968] leading-relaxed">{product.ergonomicsNote}</p>
          <p className="text-xs text-[#4e5968] leading-relaxed">{product.durabilityNote}</p>
          {product.genrankQuoteExcerpt && (
            <div className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb] p-3 text-[11px] text-[#4e5968] leading-relaxed">
              <strong className="text-[#191f28]">{product.genrankQuoteModel} 실제 추천 문구:</strong> &ldquo;
              {product.genrankQuoteExcerpt}&rdquo;{" "}
              <a
                href={product.genrankQuestionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#191f28] underline underline-offset-4"
              >
                GenRank 원문 ↗
              </a>
            </div>
          )}
        </section>

        {/* Durability by screen size */}
        {product.maxLoadKg && (
          <section className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-2">
            <h2 className="text-sm font-bold">화면 크기별 내하중 여유율 판정 (75% 기준)</h2>
            <div className="divide-y divide-[#f2f4f6] text-xs">
              {SCREEN_DEVICES.map((d) => {
                const res = evaluateLoadDurability({
                  deviceWeightKg: d.typicalWeightKg,
                  minLoadKg: product.minLoadKg,
                  maxLoadKg: product.maxLoadKg,
                });
                return (
                  <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {d.label} ({d.typicalWeightKg}kg)
                    </span>
                    <span
                      className={
                        res.status === "good"
                          ? "text-[#03a66d] font-semibold"
                          : res.status === "tight"
                            ? "text-[#d97706] font-semibold"
                            : "text-[#f04452] font-semibold"
                      }
                    >
                      {res.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {question && (
          <footer className="px-2 text-xs text-[#8b95a1] space-y-1">
            <div>
              추천 질문:{" "}
              <Link href={`/q/${question.slug}`} className="text-[#191f28] font-semibold underline underline-offset-4">
                {question.text}
              </Link>
            </div>
            <div>
              출처:{" "}
              <a
                href={question.genrankQuestionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4e5968] underline underline-offset-4"
              >
                GenRank.com ({formatWeekKo(product.genrankLatestWeek || snapshot.latestWeek)})
              </a>
            </div>
          </footer>
        )}
      </main>
    </div>
  );
}
