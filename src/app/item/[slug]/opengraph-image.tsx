import { ImageResponse } from "next/og";
import { getProductBySlug } from "@/lib/products";
import { formatKrw } from "@/lib/ergonomics";
import { getOgKoreanFont } from "@/lib/og-font";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ItemOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  const fontData = getOgKoreanFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f6f3ec",
          color: "#181816",
          padding: "56px 64px",
          border: "12px solid #181816",
          fontFamily: fontData ? "IBMPlexSansKR" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, color: "#57534a" }}>
          {`고개 들어 · ${product?.categoryLabel ?? "데스크 용품"} 제원 검산`}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", fontSize: 54, fontWeight: 700 }}>
            {product?.name ?? "제품 상세"}
          </div>
          <div style={{ display: "flex", fontSize: 27, color: "#57534a" }}>
            {product
              ? `${formatKrw(product.priceKrw)} · 보증 ${product.warrantyYears}년 · 최대 상승 +${product.maxLiftCm}cm`
              : ""}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 22, color: "#1c6b48", fontWeight: 700 }}>
          출처: GenRank.com · 내 책상 높이와 목 각도 기준 재계산
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fontData
        ? [{ name: "IBMPlexSansKR", data: fontData, style: "normal", weight: 700 }]
        : undefined,
    },
  );
}
