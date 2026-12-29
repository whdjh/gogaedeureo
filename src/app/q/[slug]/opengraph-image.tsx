import { ImageResponse } from "next/og";
import { getQuestionBySlug, getQuestionDisplayTitle } from "@/lib/genrank-data";
import { getOgKoreanFont } from "@/lib/og-font";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function QuestionOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);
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
          backgroundColor: "#ffffff",
          color: "#191f28",
          padding: "60px 68px",
          fontFamily: fontData ? "IBMPlexSansKR" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, color: "#8b95a1" }}>
          {`고개 들어 · GenRank.com 질문 분석 (${q?.latestWeek ?? ""})`}
        </div>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 700, lineHeight: 1.24 }}>
          {q ? getQuestionDisplayTitle(q) : "AI 답변 목 각도 점검"}
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 25, fontWeight: 700 }}>
          <div style={{ display: "flex", padding: "14px 24px", borderRadius: 18, background: "#f2f4f6" }}>
            {`답변 ${q?.stats.totalAnswers ?? 0}편`}
          </div>
          <div style={{ display: "flex", padding: "14px 24px", borderRadius: 18, color: "#f04452", background: "#fff0f1" }}>
            {`책상 높이 ${q?.stats.mentionsDeskHeight ?? 0}편`}
          </div>
          <div style={{ display: "flex", padding: "14px 24px", borderRadius: 18, color: "#03a66d", background: "#e8f7f1" }}>
            {`눈높이 ${q?.stats.mentionsEyeLevel ?? 0}편`}
          </div>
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
