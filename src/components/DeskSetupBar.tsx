"use client";

const QUICK_INCHES: Record<"monitor" | "laptop", number[]> = {
  monitor: [24, 27, 32, 34, 38],
  laptop: [13, 14, 15, 16, 17],
};

interface DeskSetupBarProps {
  deviceKind: "monitor" | "laptop";
  deviceInches: number;
  deviceWeightKg: number;
  deviceTopHeightCm: number;
  deskHeightCm: number;
  shortLabel: string;
  setupOpen: boolean;
  onToggleSetup: () => void;
  customSpecOpen: boolean;
  onToggleCustomSpec: () => void;
  inchesInput: string;
  weightInput: string;
  topHeightInput: string;
  onInchesInputChange: (val: string) => void;
  onInchesBlur: () => void;
  onApplyKindAndInches: (kind: "monitor" | "laptop", inches: number) => void;
  onDeskHeightChange: (cm: number) => void;
  onWeightInputChange: (val: string) => void;
  onWeightBlur: () => void;
  onTopHeightInputChange: (val: string) => void;
  onTopHeightBlur: () => void;
}

export function DeskSetupBar({
  deviceKind,
  deviceInches,
  deviceWeightKg,
  deviceTopHeightCm,
  deskHeightCm,
  shortLabel,
  setupOpen,
  onToggleSetup,
  customSpecOpen,
  onToggleCustomSpec,
  inchesInput,
  weightInput,
  topHeightInput,
  onInchesInputChange,
  onInchesBlur,
  onApplyKindAndInches,
  onDeskHeightChange,
  onWeightInputChange,
  onWeightBlur,
  onTopHeightInputChange,
  onTopHeightBlur,
}: DeskSetupBarProps) {
  return (
    <div className="rounded-2xl border border-[#e5e8eb] bg-[#f8f9fb] px-3.5 py-2.5 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[#4e5968] tabular-nums truncate">
          내 책상: <strong className="text-[#191f28]">{shortLabel} ({deviceWeightKg}kg)</strong> · 높이{" "}
          <strong className="text-[#191f28]">{deskHeightCm}cm</strong>
        </span>
        <button
          type="button"
          onClick={onToggleSetup}
          className="shrink-0 min-h-[32px] px-2.5 rounded-lg bg-white border border-[#e5e8eb] text-[11px] font-bold text-[#191f28] hover:bg-[#f2f4f6] cursor-pointer"
        >
          {setupOpen ? "접기" : "책상 변경"}
        </button>
      </div>

      {setupOpen && (
        <div className="pt-2.5 border-t border-[#e5e8eb] space-y-3">
          <div className="rounded-xl bg-[#e5e8eb]/70 p-1 grid grid-cols-2 gap-1">
            {(
              [
                { id: "monitor", label: "모니터" },
                { id: "laptop", label: "노트북" },
              ] as Array<{ id: "monitor" | "laptop"; label: string }>
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => onApplyKindAndInches(k.id, k.id === "laptop" ? 14 : 27)}
                className={`min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  deviceKind === k.id ? "bg-white text-[#191f28]" : "text-[#4e5968]"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <label htmlFor="screen-inches" className="text-xs font-medium text-[#4e5968]">
              화면 인치
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="screen-inches"
                type="number"
                step="0.1"
                min={10}
                max={49}
                value={inchesInput}
                onChange={(e) => onInchesInputChange(e.target.value)}
                onBlur={onInchesBlur}
                className="w-20 min-h-[34px] rounded-xl bg-white border border-[#e5e8eb] px-2.5 text-right text-xs font-bold tabular-nums text-[#191f28]"
              />
              <span className="text-xs text-[#4e5968]">인치</span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {QUICK_INCHES[deviceKind].map((inch) => {
              const active = Math.abs(deviceInches - inch) < 0.05;
              return (
                <button
                  key={inch}
                  type="button"
                  onClick={() => onApplyKindAndInches(deviceKind, inch)}
                  className={`min-h-[36px] rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                    active ? "bg-[#191f28] text-white" : "bg-white text-[#4e5968] border border-[#e5e8eb]"
                  }`}
                >
                  {inch}&quot;
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <label htmlFor="desk-height" className="font-medium text-[#4e5968]">
                책상 높이
              </label>
              <span className="font-bold tabular-nums text-[#191f28]">{deskHeightCm}cm</span>
            </div>
            <input
              id="desk-height"
              type="range"
              min={65}
              max={82}
              step={1}
              value={deskHeightCm}
              onChange={(e) => onDeskHeightChange(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#8b95a1]">
            <span className="tabular-nums">
              무게 {deviceWeightKg}kg · 상단 높이 {deviceTopHeightCm}cm
            </span>
            <button
              type="button"
              onClick={onToggleCustomSpec}
              className="font-semibold text-[#191f28] underline underline-offset-4 cursor-pointer"
            >
              {customSpecOpen ? "닫기" : "무게·높이 수정"}
            </button>
          </div>

          {customSpecOpen && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="custom-weight" className="block text-[11px] text-[#4e5968] mb-1">
                  무게 (kg)
                </label>
                <input
                  id="custom-weight"
                  type="number"
                  step="0.1"
                  min={0.5}
                  max={25}
                  value={weightInput}
                  onChange={(e) => onWeightInputChange(e.target.value)}
                  onBlur={onWeightBlur}
                  className="w-full min-h-[36px] rounded-xl bg-white border border-[#e5e8eb] px-3 text-xs font-semibold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="custom-top" className="block text-[11px] text-[#4e5968] mb-1">
                  상단 높이 (cm)
                </label>
                <input
                  id="custom-top"
                  type="number"
                  step="0.5"
                  min={15}
                  max={75}
                  value={topHeightInput}
                  onChange={(e) => onTopHeightInputChange(e.target.value)}
                  onBlur={onTopHeightBlur}
                  className="w-full min-h-[36px] rounded-xl bg-white border border-[#e5e8eb] px-3 text-xs font-semibold tabular-nums"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
