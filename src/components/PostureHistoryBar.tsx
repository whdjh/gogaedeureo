"use client";

import { calcCervicalLoadKg } from "@/lib/ergonomics";
import { formatWeekKo } from "@/lib/genrank-data";

export interface SavedDesk {
  angleDeg: number;
  deskHeightCm: number;
  deviceName: string;
  deviceKind: "laptop" | "monitor";
  deviceInches: number;
  deviceWeightKg: number;
  deviceTopHeightCm: number;
  savedAt: string;
  savedWeek: string;
  pickedSlug?: string;
}

export interface PostureHistoryEntry {
  angleDeg: number;
  loadKg: number;
  deskHeightCm: number;
  deviceName: string;
  savedAt: string;
  savedWeek: string;
  pickedName?: string;
}

interface PostureHistoryBarProps {
  angleDeg: number;
  loadKg: number;
  latestWeek: string;
  savedDesk: SavedDesk | null;
  history: PostureHistoryEntry[];
  justSaved: boolean;
  copiedText: string;
  onRestoreSaved: () => void;
  onSaveDesk: () => void;
  onDownloadPng: () => void;
  onCopySummary: () => void;
  onDownloadIcs: () => void;
}

export function PostureHistoryBar({
  angleDeg,
  loadKg,
  latestWeek,
  savedDesk,
  history,
  justSaved,
  copiedText,
  onRestoreSaved,
  onSaveDesk,
  onDownloadPng,
  onCopySummary,
  onDownloadIcs,
}: PostureHistoryBarProps) {
  return (
    <div className="rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-5 border border-[#e5e8eb] space-y-3">
      {savedDesk && (
        <div className="rounded-xl bg-[#f8f9fb] border border-[#e5e8eb]/80 px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs leading-relaxed min-w-0">
              <div className="font-semibold text-[#191f28] tabular-nums truncate">
                지난 기록 ({savedDesk.savedAt}) · {savedDesk.angleDeg}° / {calcCervicalLoadKg(savedDesk.angleDeg)}kg
              </div>
              {angleDeg < savedDesk.angleDeg ? (
                <div className="text-[#03a66d] font-semibold tabular-nums">
                  지금은 {savedDesk.angleDeg - angleDeg}° 더 펴졌습니다 (-
                  {(calcCervicalLoadKg(savedDesk.angleDeg) - loadKg).toFixed(1)}kg)
                </div>
              ) : (
                <div className="text-[#8b95a1] tabular-nums">
                  책상 {savedDesk.deskHeightCm}cm · {savedDesk.deviceName || `${savedDesk.deviceInches || 27}"`}
                </div>
              )}
              {savedDesk.savedWeek && savedDesk.savedWeek !== latestWeek && (
                <div className="text-[11px] font-semibold text-[#03a66d]">
                  새 측정 주({formatWeekKo(latestWeek)}) 갱신됨
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onRestoreSaved}
              className="shrink-0 min-h-[34px] px-3 rounded-xl bg-white border border-[#e5e8eb] text-xs font-semibold text-[#191f28] hover:bg-[#f2f4f6] cursor-pointer"
            >
              불러오기
            </button>
          </div>

          {history.length >= 2 && (
            <div className="pt-2 border-t border-[#e5e8eb]/70 flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#8b95a1] tabular-nums">
                최근 {history.length}회 각도 추이 ({history[history.length - 1]?.angleDeg}° → {history[0]?.angleDeg}°)
              </span>
              <svg viewBox="0 0 120 26" className="w-28 h-6 shrink-0" aria-label="목 각도 변화 추이 그래프">
                {(() => {
                  const pts = [...history].reverse();
                  const step = pts.length > 1 ? 110 / (pts.length - 1) : 0;
                  const poly = pts
                    .map((pt, i) => {
                      const x = 5 + i * step;
                      const y = 22 - (Math.min(60, Math.max(0, pt.angleDeg)) / 60) * 18;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(" ");
                  return (
                    <>
                      <polyline fill="none" stroke="#03a66d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={poly} />
                      {pts.map((pt, i) => {
                        const x = 5 + i * step;
                        const y = 22 - (Math.min(60, Math.max(0, pt.angleDeg)) / 60) * 18;
                        return <circle key={`${pt.savedAt}-${i}`} cx={x} cy={y} r="2.4" fill="#191f28" />;
                      })}
                    </>
                  );
                })()}
              </svg>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#191f28]">내 목 각도 기록장 &amp; 결과 저장</h3>
          <p className="text-[11px] text-[#8b95a1] mt-0.5">
            설치 전·후 각도 변화를 기록하고 매주 일요일 GenRank 새 순위와 비교하세요.
          </p>
        </div>
        {history.length > 0 && (
          <span className="shrink-0 rounded-full bg-[#e8f7f1] px-2.5 py-1 text-[11px] font-bold text-[#03a66d] tabular-nums">
            {history.length}회 기록
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={onSaveDesk}
          className="min-h-[42px] rounded-xl bg-[#03a66d] text-white text-xs font-semibold hover:bg-[#028c5c] cursor-pointer px-2"
        >
          {justSaved ? "기록 완료 ✓" : `지금 ${angleDeg}° 기록`}
        </button>
        <button
          type="button"
          onClick={onDownloadPng}
          className="min-h-[42px] rounded-xl bg-[#191f28] text-white text-xs font-semibold hover:bg-[#333d4b] cursor-pointer px-2"
        >
          진단 카드 PNG
        </button>
        <button
          type="button"
          onClick={onCopySummary}
          className="min-h-[42px] rounded-xl border border-[#e5e8eb] text-[#4e5968] text-xs font-medium hover:bg-[#f8f9fb] cursor-pointer px-2"
        >
          텍스트 복사
        </button>
        <button
          type="button"
          onClick={onDownloadIcs}
          className="min-h-[42px] rounded-xl border border-[#e5e8eb] text-[#4e5968] text-xs font-medium hover:bg-[#f8f9fb] cursor-pointer px-2"
        >
          일요일 알림 (.ics)
        </button>
      </div>

      {copiedText && (
        <p role="status" className="text-center text-xs font-semibold text-[#03a66d]">
          {copiedText}
        </p>
      )}
    </div>
  );
}
