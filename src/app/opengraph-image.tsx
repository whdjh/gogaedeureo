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
          backgroundColor: "#f6f3ec",
          color: "#181816",
          padding: "56px 64px",
          border: "12px solid #181816",
          fontFamily: fontData ? "IBMPlexSansKR" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#57534a" }}>
          <span>고개 들어 · 내 목 각도 × 책상 높이 검산</span>
          <span>{`GenRank.com ${latestWeek} 주 (${weeks.length}주 집계)`}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>
            <span>AI가 권한 모니터암·독서대,</span>
            <span>내 목을 몇 도 펴줄까?</span>
          </div>
          <div style={{ display: "flex", fontSize: 25, color: "#57534a", marginTop: 8 }}>
            {`최근 ${weeks.length}주 AI 답변 ${summary.totalAnswers}편 중 책상 높이 ${summary.mentionsDeskHeight}편 · 내하중 여유 ${summary.mentionsLoadMargin}편`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 24, fontSize: 24, fontWeight: 700 }}>
          <div style={{ display: "flex", padding: "12px 22px", border: "2px solid #c63b29", color: "#c63b29", background: "#faecea" }}>
            30° = 경추 하중 18.1kg
          </div>
          <div style={{ display: "flex", padding: "12px 22px", border: "2px solid #1c6b48", color: "#1c6b48", background: "#e7f3ec" }}>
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
