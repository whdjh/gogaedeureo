import { NextResponse } from "next/server";
import { getGenRankData } from "@/lib/genrank-data";
import { getProductsWithGenRank } from "@/lib/products";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const simulate = searchParams.get("simulate");

  if (simulate === "slow") {
    await new Promise((resolve) => setTimeout(resolve, 3400));
  }

  if (simulate === "error") {
    return NextResponse.json(
      {
        error: "GENRANK_UPSTREAM_UNAVAILABLE",
        message: "GenRank.com 최신 측정 주 응답을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
      },
      { status: 503 },
    );
  }

  const snapshot = getGenRankData();
  const products = simulate === "empty" ? [] : getProductsWithGenRank();

  return NextResponse.json(
    {
      latestWeek: snapshot.latestWeek,
      fetchedAt: snapshot.fetchedAt,
      totalAnswers: snapshot.summary.totalAnswers,
      questionCount: snapshot.questions.length,
      productCount: products.length,
      products,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    },
  );
}
