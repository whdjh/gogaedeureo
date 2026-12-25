import { ImageResponse } from "next/og";
import { getQuestionBySlug } from "@/lib/genrank-data";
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
          backgroundColor: "#f6f3ec",
          color: "#181816",
          padding: "56px 64px",
          border: "12px solid #181816",
          fontFamily: fontData ? "IBMPlexSansKR" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, color: "#57534a" }}>
          {`고개 들어 · GenRank.com 질문 분석 (${q?.latestWeek ?? ""})`}
        </div>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 700, lineHeight: 1.24 }}>
          {q?.text ?? "AI 답변 목 각도 점검"}
        </div>
        <div style={{ display: "flex", gap: 20, fontSize: 25, fontWeight: 700 }}>
          <div style={{ display: "flex", padding: "12px 20px", border: "2px solid #181816", background: "#fdfbf7" }}>
            {`답변 ${q?.stats.totalAnswers ?? 0}편`}
          </div>
          <div style={{ display: "flex", padding: "12px 20px", border: "2px solid #c63b29", color: "#c63b29", background: "#faecea" }}>
            {`책상 높이 ${q?.stats.mentionsDeskHeight ?? 0}편`}
          </div>
          <div style={{ display: "flex", padding: "12px 20px", border: "2px solid #1c6b48", color: "#1c6b48", background: "#e7f3ec" }}>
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
