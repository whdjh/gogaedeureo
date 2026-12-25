"use client";

import { calcCervicalLoadKg, getPostureSeverity } from "@/lib/ergonomics";

interface NeckAngleDiagramProps {
  angleDeg: number;
  afterAngleDeg?: number;
  deskHeightCm?: number;
  deviceLabel?: string;
  neededLiftCm?: number;
  productLiftCm?: number;
  productName?: string;
}

export function NeckAngleDiagram({
  angleDeg,
  afterAngleDeg,
  deskHeightCm = 72,
  deviceLabel = "27\" 모니터",
  neededLiftCm = 15,
  productLiftCm = 0,
  productName,
}: NeckAngleDiagramProps) {
  const clamped = Math.max(0, Math.min(60, Math.round(angleDeg)));
  const loadKg = calcCervicalLoadKg(clamped);
  const severity = getPostureSeverity(clamped);

  const strokeColor =
    severity.level === "danger"
      ? "#c63b29"
      : severity.level === "caution"
        ? "#a86812"
        : "#1c6b48";

  // Drafting cross-section coordinate system (viewBox 0 0 360 220)
  // Floor baseline at y=204
  // Person C7 shoulder pivot at (92, 146)
  const px = 92;
  const py = 146;
  const neckLen = 52;
  const rad = (clamped * Math.PI) / 180;
  const headX = px + neckLen * Math.sin(rad);
  const headY = py - neckLen * Math.cos(rad);

  const arcRadius = 72;
  const arcEndX = px + arcRadius * Math.sin(rad);
  const arcEndY = py - arcRadius * Math.cos(rad);

  const hasAfter = typeof afterAngleDeg === "number" && afterAngleDeg < clamped;
  const afterRad = hasAfter ? (Math.max(0, Math.min(60, afterAngleDeg)) * Math.PI) / 180 : 0;
  const afterHeadX = px + neckLen * Math.sin(afterRad);
  const afterHeadY = py - neckLen * Math.cos(afterRad);

  // Desk top Y: 65cm -> y=166, 82cm -> y=140
  const deskY = Math.round(166 - ((deskHeightCm - 65) / (82 - 65)) * 26);

  // Screen position on desk (x=256)
  const screenX = 258;
  const baseScreenH = 42;
  const liftPx = Math.min(46, Math.round(productLiftCm * 1.45));
  const screenBottomY = deskY - 8 - liftPx;
  const screenTopY = screenBottomY - baseScreenH;

  // Eye position on head
  const eyeX = headX + 12 * Math.cos(rad);
  const eyeY = headY + 12 * Math.sin(rad) - 2;

  const ticks = [0, 15, 30, 45, 60];

  return (
    <div className="w-full border border-[#d7d0c2] bg-[#f6f3ec] p-2">
      <svg
        viewBox="0 0 360 220"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`책상 높이 ${deskHeightCm}cm, 현재 목 꺾임 각도 ${clamped}도, 경추 하중 ${loadKg}kg`}
      >
        {/* Subtle blueprint horizontal ruler lines */}
        <line x1="12" y1="60" x2="348" y2="60" stroke="#e4dfd2" strokeWidth="1" />
        <line x1="12" y1="110" x2="348" y2="110" stroke="#e4dfd2" strokeWidth="1" />
        <line x1="12" y1="160" x2="348" y2="160" stroke="#e4dfd2" strokeWidth="1" />

        {/* Protractor outer guide arc 0..60 deg */}
        <path
          d={`M ${px} ${py - arcRadius} A ${arcRadius} ${arcRadius} 0 0 1 ${px + arcRadius * Math.sin(Math.PI / 3)} ${py - arcRadius * Math.cos(Math.PI / 3)}`}
          fill="none"
          stroke="#c8c0b0"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />

        {/* Protractor ticks */}
        {ticks.map((deg) => {
          const r = (deg * Math.PI) / 180;
          const x1 = px + (arcRadius - 3) * Math.sin(r);
          const y1 = py - (arcRadius - 3) * Math.cos(r);
          const x2 = px + (arcRadius + 3) * Math.sin(r);
          const y2 = py - (arcRadius + 3) * Math.cos(r);
          const lx = px + (arcRadius + 13) * Math.sin(r);
          const ly = py - (arcRadius + 13) * Math.cos(r);
          return (
            <g key={deg}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8c8577" strokeWidth="1" />
              <text x={lx} y={ly + 3} textAnchor="middle" fontSize="9.5" fill="#787368" className="tabular-nums">
                {deg}°
              </text>
            </g>
          );
        })}

        {/* Active angle sector */}
        {clamped > 0 && (
          <path
            d={`M ${px} ${py} L ${px} ${py - arcRadius} A ${arcRadius} ${arcRadius} 0 0 1 ${arcEndX} ${arcEndY} Z`}
            fill={strokeColor}
            fillOpacity="0.11"
          />
        )}
        {clamped > 0 && (
          <path
            d={`M ${px} ${py - arcRadius} A ${arcRadius} ${arcRadius} 0 0 1 ${arcEndX} ${arcEndY}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
          />
        )}

        {/* Vertical 0 deg reference */}
        <line x1={px} y1={py} x2={px} y2={py - arcRadius - 8} stroke="#9f9788" strokeWidth="1" strokeDasharray="2 3" />

        {/* Seated torso */}
        <path
          d={`M ${px - 22} 204 L ${px - 14} ${py + 4} Q ${px} ${py - 4} ${px + 16} ${py + 8} L ${px + 20} 204`}
          fill="#e7e1d4"
          stroke="#8c8577"
          strokeWidth="1.4"
        />

        {/* Improved posture ghost (when product selected) */}
        {hasAfter && (
          <g opacity="0.72">
            <line
              x1={px}
              y1={py}
              x2={afterHeadX}
              y2={afterHeadY}
              stroke="#1c6b48"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle cx={afterHeadX} cy={afterHeadY} r="13" fill="none" stroke="#1c6b48" strokeWidth="1.5" strokeDasharray="3 2" />
            {/* Horizontal green eye-level line */}
            <line
              x1={afterHeadX + 13}
              y1={afterHeadY}
              x2={screenX - 8}
              y2={afterHeadY}
              stroke="#1c6b48"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          </g>
        )}

        {/* Current neck vector */}
        <line x1={px} y1={py} x2={headX} y2={headY} stroke={strokeColor} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx={px} cy={py} r="4" fill="#181816" />

        {/* Head */}
        <g transform={`translate(${headX}, ${headY}) rotate(${clamped})`}>
          <circle cx="0" cy="0" r="15" fill="#fdfbf7" stroke={strokeColor} strokeWidth="2.2" />
          <path d="M 15 -2 L 20 2 L 14 5" fill="none" stroke={strokeColor} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="8" cy="-2" r="1.8" fill="#181816" />
        </g>

        {/* Gaze line from current eye toward screen */}
        <line
          x1={eyeX + 6}
          y1={eyeY}
          x2={screenX - 8}
          y2={Math.min(deskY - 12, screenTopY + baseScreenH * 0.55)}
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeDasharray="3 3"
          opacity="0.75"
        />

        {/* Desk structure */}
        <rect x="175" y={deskY} width="150" height="7" fill="#181816" />
        <line x1="186" y1={deskY + 7} x2="186" y2="204" stroke="#57534a" strokeWidth="2.5" />
        <line x1="312" y1={deskY + 7} x2="312" y2="204" stroke="#57534a" strokeWidth="2.5" />

        {/* Desk height dimension callout */}
        <line x1="330" y1={deskY} x2="330" y2="204" stroke="#57534a" strokeWidth="1" />
        <line x1="326" y1={deskY} x2="334" y2={deskY} stroke="#57534a" strokeWidth="1" />
        <line x1="326" y1="204" x2="334" y2="204" stroke="#57534a" strokeWidth="1" />
        <text x="344" y={(deskY + 204) / 2 + 3} textAnchor="middle" fontSize="9.5" fill="#181816" className="tabular-nums">
          {deskHeightCm}
        </text>
        <text x="344" y={(deskY + 204) / 2 + 13} textAnchor="middle" fontSize="8" fill="#787368">
          cm
        </text>

        {/* Monitor arm / stand riser */}
        {productLiftCm > 0 ? (
          <g>
            {/* Clamp + articulated arm */}
            <rect x="284" y={deskY - 4} width="10" height="14" fill="#1c6b48" />
            <path
              d={`M 289 ${deskY - 4} L 289 ${screenBottomY + 18} L ${screenX + 4} ${screenBottomY + 12}`}
              fill="none"
              stroke="#1c6b48"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <text
              x="293"
              y={screenBottomY + 26}
              fontSize="9"
              fill="#1c6b48"
              fontWeight="700"
              className="tabular-nums"
            >
              +{productLiftCm}cm
            </text>
          </g>
        ) : (
          <g>
            <line x1={screenX + 2} y1={deskY} x2={screenX + 2} y2={screenBottomY + 8} stroke="#8c8577" strokeWidth="3" />
            <line x1={screenX - 10} y1={deskY} x2={screenX + 14} y2={deskY} stroke="#8c8577" strokeWidth="3" />
          </g>
        )}

        {/* Screen profile */}
        <rect
          x={screenX - 4}
          y={screenTopY}
          width="8"
          height={baseScreenH}
          fill="#fdfbf7"
          stroke="#181816"
          strokeWidth="2"
        />
        <text x={screenX} y={screenTopY - 6} textAnchor="middle" fontSize="9.5" fill="#181816" fontWeight="600">
          {deviceLabel}
        </text>

        {/* Top-left drafting title stamp */}
        <text x="14" y="18" fontSize="10" fill="#57534a" fontWeight="600" className="tabular-nums">
          현재 {clamped}° ({loadKg}kg)
          {hasAfter ? ` → 적용 시 ${afterAngleDeg}°` : ` · 필요 +${neededLiftCm}cm`}
        </text>
        {productName && (
          <text x="14" y="31" fontSize="9" fill="#1c6b48" fontWeight="600">
            시뮬레이션: {productName}
          </text>
        )}

        {/* Floor line */}
        <line x1="12" y1="204" x2="348" y2="204" stroke="#181816" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
