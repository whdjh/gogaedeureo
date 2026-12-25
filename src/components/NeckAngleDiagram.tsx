"use client";

import { calcCervicalLoadKg, getPostureSeverity } from "@/lib/ergonomics";

interface NeckAngleDiagramProps {
  angleDeg: number;
  afterAngleDeg?: number;
  deskHeightCm?: number;
  deviceLabel?: string;
  productLiftCm?: number;
  productCategory?: "monitor-arm" | "monitor-riser" | "book-stand" | "monitor" | "chair";
}

export function NeckAngleDiagram({
  angleDeg,
  afterAngleDeg,
  deskHeightCm = 72,
  deviceLabel = "27\" 모니터",
  productLiftCm = 0,
  productCategory,
}: NeckAngleDiagramProps) {
  const clamped = Math.max(0, Math.min(60, Math.round(angleDeg)));
  const loadKg = calcCervicalLoadKg(clamped);
  const severity = getPostureSeverity(clamped);

  const activeColor =
    severity.level === "danger"
      ? "#f04452"
      : severity.level === "caution"
        ? "#d97706"
        : "#03a66d";

  // Clean, spacious minimalist side-profile (viewBox 0 0 360 190)
  const px = 94;
  const py = 136;
  const neckLen = 50;
  const rad = (clamped * Math.PI) / 180;
  const headX = px + neckLen * Math.sin(rad);
  const headY = py - neckLen * Math.cos(rad);

  const arcR = 68;
  const arcEndX = px + arcR * Math.sin(rad);
  const arcEndY = py - arcR * Math.cos(rad);

  const hasAfter = typeof afterAngleDeg === "number" && afterAngleDeg < clamped;
  const afterRad = hasAfter ? (Math.max(0, Math.min(60, afterAngleDeg)) * Math.PI) / 180 : 0;
  const afterHeadX = px + neckLen * Math.sin(afterRad);
  const afterHeadY = py - neckLen * Math.cos(afterRad);

  const deskY = Math.round(154 - ((deskHeightCm - 65) / (82 - 65)) * 22);
  const screenX = 258;
  const screenH = 40;
  const effectiveLift = productCategory === "chair" ? 0 : productLiftCm;
  const liftPx = Math.min(44, Math.round(effectiveLift * 1.4));
  const screenBottomY = deskY - 8 - liftPx;
  const screenTopY = screenBottomY - screenH;

  return (
    <div className="w-full rounded-2xl bg-[#f8f9fb] px-3 py-2">
      <svg
        viewBox="0 0 360 190"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`책상 높이 ${deskHeightCm}cm, 현재 목 각도 ${clamped}도, 경추 하중 ${loadKg}kg`}
      >
        {/* Soft background angle arc (0..60 deg) */}
        <path
          d={`M ${px} ${py - arcR} A ${arcR} ${arcR} 0 0 1 ${px + arcR * Math.sin(Math.PI / 3)} ${py - arcR * Math.cos(Math.PI / 3)}`}
          fill="none"
          stroke="#e5e8eb"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Active colored angle arc */}
        {clamped > 0 && (
          <path
            d={`M ${px} ${py - arcR} A ${arcR} ${arcR} 0 0 1 ${arcEndX} ${arcEndY}`}
            fill="none"
            stroke={activeColor}
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}

        {/* 0 deg vertical guide */}
        <line
          x1={px}
          y1={py}
          x2={px}
          y2={py - arcR - 6}
          stroke="#d1d6db"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />

        {/* Minimalist seated torso */}
        <path
          d={`M ${px - 20} 178 L ${px - 13} ${py + 4} Q ${px} ${py - 4} ${px + 15} ${py + 8} L ${px + 18} 178 Z`}
          fill="#e5e8eb"
        />

        {/* Target improved posture ghost */}
        {hasAfter && (
          <g opacity="0.65">
            <line
              x1={px}
              y1={py}
              x2={afterHeadX}
              y2={afterHeadY}
              stroke="#03a66d"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="4 5"
            />
            <circle cx={afterHeadX} cy={afterHeadY} r="13" fill="none" stroke="#03a66d" strokeWidth="2" strokeDasharray="3 3" />
          </g>
        )}

        {/* Current neck & head */}
        <line
          x1={px}
          y1={py}
          x2={headX}
          y2={headY}
          stroke={activeColor}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx={px} cy={py} r="4.5" fill="#191f28" />
        <g transform={`translate(${headX}, ${headY}) rotate(${clamped})`}>
          <circle cx="0" cy="0" r="15" fill="#ffffff" stroke={activeColor} strokeWidth="3" />
          <circle cx="7" cy="-2" r="2" fill="#191f28" />
        </g>

        {/* Subtle gaze line */}
        <line
          x1={headX + 16 * Math.cos(rad)}
          y1={headY + 16 * Math.sin(rad)}
          x2={screenX - 10}
          y2={Math.min(deskY - 12, screenTopY + screenH * 0.5)}
          stroke={activeColor}
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.45"
        />

        {/* Desk */}
        <rect x="180" y={deskY} width="142" height="7" rx="3.5" fill="#333d4b" />
        <line x1="194" y1={deskY + 7} x2="194" y2="178" stroke="#b0b8c1" strokeWidth="3" strokeLinecap="round" />
        <line x1="308" y1={deskY + 7} x2="308" y2="178" stroke="#b0b8c1" strokeWidth="3" strokeLinecap="round" />

        {/* Desk height label */}
        <text x="336" y={(deskY + 178) / 2 + 4} textAnchor="middle" fontSize="11" fill="#8b95a1" fontWeight="600" className="tabular-nums">
          {deskHeightCm}cm
        </text>

        {/* Product-specific riser / arm / stand visual */}
        {effectiveLift > 0 && productCategory === "monitor-riser" ? (
          <g>
            {/* Desk riser block */}
            <rect
              x={screenX - 24}
              y={deskY - Math.max(10, liftPx)}
              width="48"
              height={Math.max(10, liftPx)}
              rx="3"
              fill="#e8f7f1"
              stroke="#03a66d"
              strokeWidth="2"
            />
            <line
              x1={screenX + 1}
              y1={deskY - Math.max(10, liftPx)}
              x2={screenX + 1}
              y2={screenBottomY}
              stroke="#4e5968"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        ) : effectiveLift > 0 && productCategory === "book-stand" ? (
          <g>
            {/* Angled 2-tier stand */}
            <path
              d={`M ${screenX - 18} ${deskY} L ${screenX + 16} ${deskY} L ${screenX + 4} ${screenBottomY + 2} Z`}
              fill="#e8f7f1"
              stroke="#03a66d"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        ) : effectiveLift > 0 ? (
          <g>
            {/* Articulated monitor arm */}
            <rect x="286" y={deskY - 3} width="10" height="12" rx="2" fill="#03a66d" />
            <path
              d={`M 291 ${deskY - 3} L 291 ${screenTopY + screenH * 0.55} L ${screenX + 4} ${screenTopY + screenH * 0.55}`}
              fill="none"
              stroke="#03a66d"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <g>
            <line x1={screenX + 1} y1={deskY} x2={screenX + 1} y2={screenBottomY} stroke="#b0b8c1" strokeWidth="3.5" strokeLinecap="round" />
            <line x1={screenX - 10} y1={deskY} x2={screenX + 14} y2={deskY} stroke="#b0b8c1" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}

        {/* Screen */}
        <rect
          x={screenX - 4}
          y={screenTopY}
          width="8"
          height={screenH}
          rx="3"
          fill="#191f28"
        />
        <text x={screenX} y={screenTopY - 8} textAnchor="middle" fontSize="11" fill="#4e5968" fontWeight="600">
          {deviceLabel}
        </text>

        {/* Soft floor */}
        <line x1="20" y1="178" x2="340" y2="178" stroke="#e5e8eb" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
