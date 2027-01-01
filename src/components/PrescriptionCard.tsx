"use client";

import Link from "next/link";
import { formatKrw } from "@/lib/ergonomics";
import { formatWeekKo } from "@/lib/genrank-data";
import type { EnrichedProduct } from "./DeskPostureApp";

export interface EvaluatedProduct {
  product: EnrichedProduct;
  sim: {
    afterAngleDeg: number;
    beforeLoadKg: number;
    afterLoadKg: number;
    savedKg: number;
    reachesEyeLevel: boolean;
    shortfallCm: number;
  };
  durability: {
    status: "good" | "tight" | "overload" | "too-light" | "na";
    ratioPct: number | null;
    label: string;
  };
  sizeExceeded: boolean;
  yearlyCost: number;
}

interface PrescriptionCardProps {
  item: EvaluatedProduct;
  rankIndex: number;
  isSelected: boolean;
  angleDeg: number;
  deskHeightCm: number;
  latestWeekFallback: string;
  onSelect: () => void;
  onCopySearch: (query: string, label: string) => void;
}

export function PrescriptionCard({
  item,
  rankIndex,
  isSelected,
  angleDeg,
  deskHeightCm,
  latestWeekFallback,
  onSelect,
  onCopySearch,
}: PrescriptionCardProps) {
  const { product, sim, durability, sizeExceeded, yearlyCost } = item;
  const isPrimary = rankIndex === 0;
  const savedBottles = Math.max(1, Math.round(sim.savedKg / 2));

  const durBadge =
    durability.status === "overload" || durability.status === "too-light"
      ? "bg-[#fff0f1] text-[#f04452]"
      : durability.status === "tight"
        ? "bg-[#fef7e6] text-[#d97706]"
        : "bg-[#e8f7f1] text-[#03a66d]";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-5 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#191f28] ${
        isSelected
          ? "ring-2 ring-[#191f28] shadow-[0_6px_20px_rgba(25,31,40,0.08)]"
          : "border border-[#e5e8eb] hover:border-[#b0b8c1]"
      }`}
    >
      {/* Top prescription header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {isPrimary && (
              <span className="rounded-md bg-[#191f28] text-white px-2 py-0.5 text-[10px] font-bold">
                지금 내 목 1순위 처방
              </span>
            )}
            {isSelected && (
              <span className="rounded-md bg-[#e8f7f1] text-[#03a66d] px-2 py-0.5 text-[10px] font-bold">
                캔버스 적용 중
              </span>
            )}
          </div>
          <h3 className="text-[16px] sm:text-[17px] font-extrabold text-[#191f28] tracking-tight truncate">
            {product.name}
          </h3>
          <p className="text-[11px] sm:text-xs text-[#8b95a1] mt-0.5 tabular-nums">
            <a
              href={product.genrankEntityUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-[#4e5968] underline underline-offset-2 hover:text-[#191f28] font-medium"
            >
              {product.genrankMentions4w > 0
                ? `GenRank AI 언급 ${product.genrankMentions4w}회 (${formatWeekKo(product.genrankLatestWeek)}) ↗`
                : `GenRank 원문 (${formatWeekKo(product.genrankLatestWeek || latestWeekFallback)}) ↗`}
            </a>{" "}
            · 보증 {product.warrantyYears}년 (연 {formatKrw(yearlyCost)})
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[15px] sm:text-[16px] font-extrabold text-[#191f28] tabular-nums">
            {formatKrw(product.priceKrw)}
          </div>
          {product.category === "chair" ? (
            <div className="text-[11px] font-semibold text-[#8b95a1] mt-0.5">화면 높이 +0cm</div>
          ) : (
            <div className="text-xs font-extrabold tabular-nums text-[#03a66d] mt-0.5">
              {sim.savedKg > 0 ? `생수 ${savedBottles}병 덜어냄 (-${sim.savedKg}kg)` : `${angleDeg}° → ${sim.afterAngleDeg}°`}
            </div>
          )}
        </div>
      </div>

      {/* Physical fit & load badges */}
      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
        {product.category === "chair" ? (
          <span className="rounded-lg px-2.5 py-1 bg-[#f2f4f6] text-[#4e5968]">
            허리 지지 · 책상 {deskHeightCm}cm 팔꿈치 보조
          </span>
        ) : (
          <span
            className={`rounded-lg px-2.5 py-1 tabular-nums ${
              sim.reachesEyeLevel ? "bg-[#e8f7f1] text-[#03a66d]" : "bg-[#fff0f1] text-[#f04452]"
            }`}
          >
            {sim.reachesEyeLevel ? `눈높이 충족 (+${product.maxLiftCm}cm)` : `높이 ${sim.shortfallCm}cm 부족`}
          </span>
        )}

        {sizeExceeded && product.supportedInches && (
          <span className="rounded-lg px-2.5 py-1 bg-[#fff0f1] text-[#f04452] tabular-nums">
            지원 크기 초과 (최대 {product.supportedInches[1]}인치)
          </span>
        )}

        {durability.status !== "na" && (
          <span className={`rounded-lg px-2.5 py-1 tabular-nums ${durBadge}`}>{durability.label}</span>
        )}

        {product.hasElevation === false && (
          <span className="rounded-lg px-2.5 py-1 bg-[#fff0f1] text-[#f04452]">기본 스탠드 높이조절 불가</span>
        )}
      </div>

      {/* Real GenRank AI response excerpt (always visible on selected or top pick) */}
      {product.genrankQuoteExcerpt && (isPrimary || isSelected) && (
        <p className="mt-2.5 rounded-xl bg-[#f8f9fb] border border-[#e5e8eb]/70 px-3 py-2 text-[11px] text-[#4e5968] leading-relaxed">
          <a
            href={product.genrankQuestionUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-bold text-[#191f28] underline underline-offset-2"
          >
            {product.genrankQuoteModel} 원문 ↗
          </a>
          : &ldquo;{product.genrankQuoteExcerpt}&rdquo;
        </p>
      )}

      {/* Next-action row */}
      <div
        className="mt-3 pt-2.5 border-t border-[#f2f4f6] flex flex-wrap items-center justify-between gap-2 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(product.searchQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#03a66d] text-white font-semibold hover:bg-[#028c5c] inline-flex items-center"
          >
            네이버 쇼핑 ↗
          </a>
          <button
            type="button"
            onClick={() => onCopySearch(product.searchQuery, `${product.name} 검색어 복사됨`)}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#f2f4f6] text-[#191f28] font-semibold hover:bg-[#e5e8eb] cursor-pointer"
          >
            검색어 복사
          </button>
          <Link
            href={`/item/${product.slug}`}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl text-[#4e5968] font-medium hover:bg-[#f2f4f6] inline-flex items-center"
          >
            상세 제원
          </Link>
        </div>

        <div className="flex items-center gap-2.5 text-[11px]">
          <a
            href={product.genrankEntityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4e5968] hover:text-[#191f28] underline underline-offset-4"
          >
            브랜드 ↗
          </a>
          <a
            href={product.genrankQuestionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#8b95a1] hover:text-[#191f28] underline underline-offset-4"
          >
            질문 원문 ↗
          </a>
        </div>
      </div>
    </article>
  );
}
