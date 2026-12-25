import { ImageResponse } from "next/og";
import { getGenRankData } from "@/lib/genrank-data";
import { getOgKoreanFont } from "@/lib/og-font";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const { summary, latestWeek, weeks } = getGenRankData();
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
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#8b95a1" }}>
          <span style={{ color: "#191f28", fontWeight: 700 }}>고개 들어</span>
          <span>{`GenRank.com ${latestWeek} 주 (${weeks.length}주 집계)`}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 56, fontWeight: 700, lineHeight: 1.22 }}>
            <span>AI가 권한 모니터암·독서대,</span>
            <span>내 목 각도로 다시 고릅니다</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#4e5968", marginTop: 6 }}>
            {`최근 ${weeks.length}주 AI 답변 ${summary.totalAnswers}편 중 책상 높이 ${summary.mentionsDeskHeight}편 · 내하중 여유 ${summary.mentionsLoadMargin}편`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 18, fontSize: 24, fontWeight: 700 }}>
          <div style={{ display: "flex", padding: "14px 26px", borderRadius: 20, color: "#f04452", background: "#fff0f1" }}>
            30° = 경추 하중 18.1kg
          </div>
          <div style={{ display: "flex", padding: "14px 26px", borderRadius: 20, color: "#03a66d", background: "#e8f7f1" }}>
            0° 정면 = 4.5kg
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
