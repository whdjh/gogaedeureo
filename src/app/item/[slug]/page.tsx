import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CURATED_PRODUCTS, getProductBySlug, getProductsWithGenRank } from "@/lib/products";
import {
  SCREEN_DEVICES,
  evaluateLoadDurability,
  formatKrw,
} from "@/lib/ergonomics";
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

  return {
    title: `${product.name} — 눈높이·내하중·가성비 검산`,
    description: `${product.name}(${formatKrw(product.priceKrw)}, 보증 ${product.warrantyYears}년)의 최대 상승 +${product.maxLiftCm}cm, 내하중 여유율, GenRank.com AI 추천 근거를 확인합니다.`,
    alternates: {
      canonical: `/item/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} | 고개 들어`,
      description: `${product.ergonomicsNote} ${product.durabilityNote}`,
      images: [{ url: `/item/${product.slug}/opengraph-image`, width: 1200, height: 630 }],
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
    <div className="min-h-screen bg-[#f6f3ec] text-[#181816]">
      <header className="border-b border-[#181816] bg-[#fdfbf7]">
        <div className="max-w-3xl mx-auto px-4 py-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534a]">
            <Link href="/" className="underline underline-offset-4 font-semibold text-[#181816]">
              ← 고개 들어 (내 목 각도 측정)
            </Link>
            <span className="tabular-nums">측정 주: {formatWeekKo(snapshot.latestWeek)}</span>
          </div>
          <div className="text-xs text-[#787368]">{product.categoryLabel} · {product.brand}</div>
          <h1 className="text-2xl font-bold tracking-tight">{product.name}</h1>
          <p className="text-xs text-[#57534a]">
            GenRank.com 최근 {snapshot.weeks.length}주 AI 언급 <strong className="text-[#181816] tabular-nums">{product.genrankMentions4w}회</strong>
            {product.genrankBestRank ? ` (최고 ${product.genrankBestRank}위)` : ""} ·{" "}
            <a
              href={product.genrankEntityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 text-[#181816] font-medium"
            >
              GenRank.com 브랜드 페이지
            </a>
          </p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        {/* Spec table */}
        <section className="border border-[#181816] bg-[#fdfbf7]">
          <div className="border-b border-[#d7d0c2] px-4 py-3 text-sm font-bold bg-[#ede8dc]/50">
            핵심 제원 (눈높이 · 가성비 · 오래 쓰기)
          </div>
          <dl className="divide-y divide-[#ede8dc] text-xs">
            <div className="px-4 py-3 flex justify-between gap-4">
              <dt className="text-[#57534a]">참고 가격</dt>
              <dd className="font-bold tabular-nums">{formatKrw(product.priceKrw)}</dd>
            </div>
            <div className="px-4 py-3 flex justify-between gap-4">
              <dt className="text-[#57534a]">보증 기간 · 연 환산 비용</dt>
              <dd className="font-semibold tabular-nums">
                {product.warrantyYears}년 (연 {formatKrw(yearlyCost)})
              </dd>
            </div>
            <div className="px-4 py-3 flex justify-between gap-4">
              <dt className="text-[#57534a]">최대 높이 상승 폭</dt>
              <dd className="font-bold tabular-nums text-[#1c6b48]">+{product.maxLiftCm}cm</dd>
            </div>
            {product.maxLoadKg && (
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#57534a]">지지 하중 범위</dt>
                <dd className="font-semibold tabular-nums">
                  {product.minLoadKg ?? 0}kg ~ {product.maxLoadKg}kg
                </dd>
              </div>
            )}
            {product.springType && (
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#57534a]">지지 구조</dt>
                <dd className="font-semibold">{product.springType}</dd>
              </div>
            )}
            {product.deskClampRangeMm && (
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#57534a]">설치 가능 책상 상판 두께</dt>
                <dd className="font-semibold tabular-nums">
                  {product.deskClampRangeMm[0]}mm ~ {product.deskClampRangeMm[1]}mm
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Ergonomics & Durability explanation */}
        <section className="border border-[#d7d0c2] bg-[#fdfbf7] p-4 space-y-2 text-sm leading-relaxed">
          <h2 className="font-bold text-[#181816]">눈높이 · 내구 체크</h2>
          <p className="text-xs text-[#57534a]">{product.ergonomicsNote}</p>
          <p className="text-xs text-[#57534a]">{product.durabilityNote}</p>
        </section>

        {/* Screen size durability table (if product has load capacity) */}
        {product.maxLoadKg && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold">화면 크기별 내하중 여유율 판정 (75% 기준)</h2>
            <div className="border border-[#d7d0c2] bg-[#fdfbf7] divide-y divide-[#ede8dc] text-xs">
              {SCREEN_DEVICES.map((d) => {
                const res = evaluateLoadDurability({
                  deviceWeightKg: d.typicalWeightKg,
                  minLoadKg: product.minLoadKg,
                  maxLoadKg: product.maxLoadKg,
                });
                return (
                  <div key={d.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {d.label} ({d.typicalWeightKg}kg)
                    </span>
                    <span
                      className={
                        res.status === "good"
                          ? "text-[#1c6b48] font-semibold"
                          : res.status === "tight"
                            ? "text-[#a86812] font-semibold"
                            : "text-[#c63b29] font-semibold"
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

        {/* Linked GenRank question */}
        {question && (
          <section className="border-t border-[#d7d0c2] pt-4 text-xs text-[#57534a] space-y-1.5">
            <div>
              이 제품이 추천된 질문:{" "}
              <Link href={`/q/${question.slug}`} className="underline underline-offset-4 text-[#181816] font-semibold">
                {question.text}
              </Link>
            </div>
            <div>
              출처:{" "}
              <a
                href={question.genrankQuestionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 text-[#181816]"
              >
                GenRank.com ({formatWeekKo(snapshot.latestWeek)} 측정)
              </a>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
