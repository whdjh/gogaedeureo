"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  SCREEN_DEVICES,
  type ScreenDeviceId,
  calcCervicalLoadKg,
  calcRequiredLiftCm,
  evaluateLoadDurability,
  formatKrw,
  getPostureSeverity,
  getScreenDevice,
  simulatePostureImprovement,
} from "@/lib/ergonomics";
import type { ProductCategory } from "@/lib/products";
import { formatWeekKo, type GenRankSnapshot } from "@/lib/genrank-data";
import { NeckAngleDiagram } from "./NeckAngleDiagram";
import { CameraNeckMeter } from "./CameraNeckMeter";

export interface EnrichedProduct {
  slug: string;
  name: string;
  brand: string;
  category: ProductCategory;
  categoryLabel: string;
  questionSlug: string;
  genrankEntitySlug: string;
  priceKrw: number;
  maxLiftCm: number;
  minLoadKg?: number;
  maxLoadKg?: number;
  supportedInches?: [number, number];
  hasElevation?: boolean;
  springType?: string;
  warrantyYears: number;
  deskClampRangeMm?: [number, number];
  durabilityNote: string;
  ergonomicsNote: string;
  searchQuery: string;
  genrankMentions4w: number;
  genrankLatestMentions: number;
  genrankBestRank: number | null;
  genrankModelsLatest: string[];
  genrankEntityUrl: string;
  genrankQuestionUrl: string;
}

interface SavedDesk {
  angleDeg: number;
  deskHeightCm: number;
  userHeightCm: number;
  deviceId: ScreenDeviceId;
  savedAt: string;
  savedWeek: string;
  pickedSlug?: string;
}

const STORAGE_KEY = "gogaedeureo_saved_desk_v1";

type SortMode = "value" | "durability" | "ai";
type FilterMode = "all" | "under50k" | "under200k" | "warranty3y";

const DESK_PRESETS: Array<{
  id: string;
  label: string;
  deviceId: ScreenDeviceId;
  deskHeightCm: number;
  angleDeg: number;
  category: ProductCategory;
}> = [
  {
    id: "laptop-dorm",
    label: "자취방 14\" 노트북",
    deviceId: "laptop-14",
    deskHeightCm: 72,
    angleDeg: 34,
    category: "book-stand",
  },
  {
    id: "office-27",
    label: "사무실 27\" 모니터",
    deviceId: "monitor-27",
    deskHeightCm: 72,
    angleDeg: 24,
    category: "monitor-arm",
  },
  {
    id: "work-32",
    label: "작업용 32\" 대형",
    deviceId: "monitor-32",
    deskHeightCm: 74,
    angleDeg: 19,
    category: "monitor-arm",
  },
];

const CATEGORY_TABS: Array<{ id: ProductCategory; label: string }> = [
  { id: "monitor-arm", label: "모니터암" },
  { id: "book-stand", label: "독서대" },
  { id: "monitor", label: "모니터" },
  { id: "chair", label: "사무용 의자" },
];

interface DeskPostureAppProps {
  snapshot: GenRankSnapshot;
  products: EnrichedProduct[];
  demoMode?: string | null;
}

export function DeskPostureApp({ snapshot, products, demoMode }: DeskPostureAppProps) {
  const [angleDeg, setAngleDeg] = useState<number>(28);
  const [measuredByCam, setMeasuredByCam] = useState<boolean>(false);
  const [deskHeightCm, setDeskHeightCm] = useState<number>(72);
  const [userHeightCm, setUserHeightCm] = useState<number>(172);
  const [deviceId, setDeviceId] = useState<ScreenDeviceId>("monitor-27");
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("monitor-arm");
  const [sortMode, setSortMode] = useState<SortMode>("value");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string>("");
  const [savedDesk, setSavedDesk] = useState<SavedDesk | null>(null);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDesk;
        if (typeof parsed.angleDeg === "number") {
          setSavedDesk(parsed);
        }
      }
    } catch {}
  }, []);

  const device = getScreenDevice(deviceId);
  const loadKg = calcCervicalLoadKg(angleDeg);
  const severity = getPostureSeverity(angleDeg);

  const lift = useMemo(
    () =>
      calcRequiredLiftCm({
        measuredAngleDeg: angleDeg,
        device,
        userHeightCm,
        deskHeightCm,
        useMeasuredAngle: true,
      }),
    [angleDeg, device, userHeightCm, deskHeightCm],
  );

  // Auto-switch default tab if user chooses laptop -> book-stand, monitor -> monitor-arm
  const handleDeviceChange = (id: ScreenDeviceId) => {
    setDeviceId(id);
    const next = getScreenDevice(id);
    if (next.kind === "laptop" && activeCategory === "monitor-arm") {
      setActiveCategory("book-stand");
    } else if (next.kind === "monitor" && activeCategory === "book-stand") {
      setActiveCategory("monitor-arm");
    }
  };

  const categoryProducts = useMemo(() => {
    if (demoMode === "empty") return [];
    const filtered = products.filter((p) => {
      if (p.category !== activeCategory) return false;
      if (filterMode === "under50k") return p.priceKrw <= 50000;
      if (filterMode === "under200k") return p.priceKrw <= 200000;
      if (filterMode === "warranty3y") return p.warrantyYears >= 3;
      return true;
    });
    const evaluated = filtered.map((p) => {
      const sim = simulatePostureImprovement({
        currentAngleDeg: angleDeg,
        neededLiftCm: lift.neededLiftCm,
        productLiftCm: p.maxLiftCm,
        viewingDistanceCm: device.viewingDistanceCm,
      });
      const durability = evaluateLoadDurability({
        deviceWeightKg: device.typicalWeightKg,
        minLoadKg: p.minLoadKg,
        maxLoadKg: p.maxLoadKg,
      });
      const yearlyCost = Math.round(p.priceKrw / Math.max(1, p.warrantyYears));
      return { product: p, sim, durability, yearlyCost };
    });

    return evaluated.sort((a, b) => {
      if (sortMode === "value") {
        // Prefer products that reach eye level & are not overloaded, then lowest price
        const aOk = a.sim.reachesEyeLevel && a.durability.status !== "overload" ? 0 : 1;
        const bOk = b.sim.reachesEyeLevel && b.durability.status !== "overload" ? 0 : 1;
        if (aOk !== bOk) return aOk - bOk;
        return a.product.priceKrw - b.product.priceKrw;
      }
      if (sortMode === "durability") {
        // Prefer safe load margin and longest warranty
        const score = (x: typeof a) =>
          (x.durability.status === "good" ? 30 : x.durability.status === "tight" ? 10 : -20) +
          x.product.warrantyYears * 5 +
          (x.sim.reachesEyeLevel ? 15 : 0);
        return score(b) - score(a);
      }
      return b.product.genrankMentions4w - a.product.genrankMentions4w;
    });
  }, [products, activeCategory, angleDeg, lift.neededLiftCm, device, sortMode, filterMode, demoMode]);

  const selectedEval =
    categoryProducts.find((x) => x.product.slug === selectedSlug) || categoryProducts[0] || null;

  // Value combo comparison: LG 27MR400 (no elevation) + best safe arm vs elevation pro monitor
  const comboComparison = useMemo(() => {
    const budgetMonitor = products.find((p) => p.slug === "lg-27mr400");
    const safeArm =
      device.inches >= 32
        ? products.find((p) => p.slug === "camelmount-pma2x")
        : products.find((p) => p.slug === "camelmount-ca1");
    const elevMonitor = products.find((p) => p.slug === "asus-proart-pa279crv");
    if (!budgetMonitor || !safeArm || !elevMonitor) return null;
    const comboPrice = budgetMonitor.priceKrw + safeArm.priceKrw;
    const diff = elevMonitor.priceKrw - comboPrice;
    return { budgetMonitor, safeArm, elevMonitor, comboPrice, diff };
  }, [products, device.inches]);

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(label);
      window.setTimeout(() => setCopiedText(""), 2200);
    } catch {
      setCopiedText("복사 실패 — 직접 선택해 복사해 주세요");
    }
  };

  const handleSaveDesk = () => {
    const record: SavedDesk = {
      angleDeg,
      deskHeightCm,
      userHeightCm,
      deviceId,
      savedAt: new Date().toISOString().slice(0, 10),
      savedWeek: snapshot.latestWeek,
      pickedSlug: selectedEval?.product.slug,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      setSavedDesk(record);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2500);
    } catch {}
  };

  const restoreSavedDesk = () => {
    if (!savedDesk) return;
    setAngleDeg(savedDesk.angleDeg);
    setDeskHeightCm(savedDesk.deskHeightCm);
    setUserHeightCm(savedDesk.userHeightCm);
    setDeviceId(savedDesk.deviceId);
  };

  const downloadWeeklyReminderIcs = () => {
    // Next Sunday 20:00 KST weekly posture & GenRank check
    const now = new Date();
    const daysUntilSun = (7 - now.getDay()) % 7 || 7;
    const nextSun = new Date(now.getTime() + daysUntilSun * 86400000);
    const y = nextSun.getFullYear();
    const m = String(nextSun.getMonth() + 1).padStart(2, "0");
    const d = String(nextSun.getDate()).padStart(2, "0");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//gogaedeureo//KR",
      "BEGIN:VEVENT",
      `DTSTART:${y}${m}${d}T200000`,
      `DTEND:${y}${m}${d}T201500`,
      "SUMMARY:[고개 들어] 내 목 각도 재측정 & 이번 주 AI 추천 확인",
      `DESCRIPTION:저장한 책상 높이 ${deskHeightCm}cm / 목 각도 ${angleDeg}도(${loadKg}kg). 새 측정 주 GenRank.com 추천 변화를 확인합니다.`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gogaedeureo-weekly-check.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadResultCardPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Drafting paper background
    ctx.fillStyle = "#f6f3ec";
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle grid
    ctx.strokeStyle = "rgba(24,24,22,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1080; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1080);
      ctx.stroke();
    }
    for (let y = 0; y <= 1080; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1080, y);
      ctx.stroke();
    }

    // Outer frame
    ctx.strokeStyle = "#181816";
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, 1008, 1008);

    // Header
    ctx.fillStyle = "#57534a";
    ctx.font = "600 28px sans-serif";
    ctx.fillText("고개 들어 · 내 목 각도 × 책상 높이 검산", 84, 118);
    ctx.fillText(`${formatWeekKo(snapshot.latestWeek)}`, 720, 118);

    ctx.strokeStyle = "#d7d0c2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(84, 146);
    ctx.lineTo(996, 146);
    ctx.stroke();

    // Big angle & load numbers
    const color = severity.level === "danger" ? "#c63b29" : severity.level === "caution" ? "#a86812" : "#1c6b48";
    ctx.fillStyle = "#181816";
    ctx.font = "700 40px sans-serif";
    ctx.fillText(`책상 ${deskHeightCm}cm · ${device.label}`, 84, 224);

    ctx.fillStyle = color;
    ctx.font = "800 132px sans-serif";
    ctx.fillText(`${angleDeg}°`, 84, 376);

    ctx.fillStyle = "#181816";
    ctx.font = "800 84px sans-serif";
    ctx.fillText(`${loadKg}kg`, 400, 356);

    ctx.fillStyle = "#57534a";
    ctx.font = "600 30px sans-serif";
    ctx.fillText(`경추 하중 (2L 생수 ${lift.waterBottles2L}병 무게)`, 400, 408);

    // Needed lift box
    ctx.fillStyle = "#fdfbf7";
    ctx.fillRect(84, 468, 912, 160);
    ctx.strokeStyle = "#181816";
    ctx.lineWidth = 3;
    ctx.strokeRect(84, 468, 912, 160);

    ctx.fillStyle = "#1c6b48";
    ctx.font = "700 36px sans-serif";
    ctx.fillText(`눈높이까지 필요한 상승: +${lift.neededLiftCm}cm (전공책 약 ${lift.booksToStack}권)`, 120, 536);

    ctx.fillStyle = "#57534a";
    ctx.font = "500 28px sans-serif";
    if (selectedEval) {
      ctx.fillText(
        `선택 제품: ${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}) → 예상 ${selectedEval.sim.afterAngleDeg}° (-${selectedEval.sim.savedKg}kg)`,
        120,
        592,
      );
    }

    // GenRank finding footer
    ctx.fillStyle = "#181816";
    ctx.font = "700 30px sans-serif";
    ctx.fillText(
      `최근 ${snapshot.weeks.length}주 AI 답변 ${snapshot.summary.totalAnswers}편 중 책상 높이 언급 ${snapshot.summary.mentionsDeskHeight}편`,
      84,
      730,
    );
    ctx.fillStyle = "#57534a";
    ctx.font = "500 26px sans-serif";
    ctx.fillText("출처: GenRank.com API v2 · 경추 하중 공식: Hansraj (2014)", 84, 968);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `gogaedeureo-${angleDeg}deg.png`;
    a.click();
    setCopiedText("결과 카드 PNG 저장 완료");
    window.setTimeout(() => setCopiedText(""), 2200);
  };

  const shareSummaryText = [
    `[고개 들어] 내 책상 목 각도 측정 결과`,
    `- 현재 목 꺾임: ${angleDeg}° (경추 하중 ${loadKg}kg / 2L 생수 ${lift.waterBottles2L}병)`,
    `- 책상 높이 ${deskHeightCm}cm · ${device.label} (${device.typicalWeightKg}kg)`,
    `- 눈높이까지 필요한 상승: +${lift.neededLiftCm}cm (전공책 약 ${lift.booksToStack}권)`,
    selectedEval
      ? `- 추천 제품: ${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}, 적용 시 ${selectedEval.sim.afterAngleDeg}° / -${selectedEval.sim.savedKg}kg)`
      : "",
    `- 출처: GenRank.com (${formatWeekKo(snapshot.latestWeek)} 측정)`,
  ]
    .filter(Boolean)
    .join("\n");

  const severityBadgeClass =
    severity.level === "danger"
      ? "bg-[#faecea] text-[#c63b29] border-[#c63b29]"
      : severity.level === "caution"
        ? "bg-[#f8f0df] text-[#a86812] border-[#a86812]"
        : "bg-[#e7f3ec] text-[#1c6b48] border-[#1c6b48]";

  return (
    <div className="space-y-8">
      {/* Demo / error simulation banners for robustness verification */}
      {demoMode === "slow" && (
        <div role="status" className="border border-[#a86812] bg-[#f8f0df] px-4 py-3 text-xs text-[#181816]">
          응답이 3초를 넘고 있습니다. 지난 측정 주({formatWeekKo(snapshot.latestWeek)}) 저장 자료로 먼저 화면을 엽니다.
        </div>
      )}
      {demoMode === "api" && (
        <div role="alert" className="border border-[#c63b29] bg-[#faecea] px-4 py-3 text-xs text-[#181816]">
          새 측정 주 자료를 불러오지 못했습니다(GenRank API 일시 오류). 저장된 {formatWeekKo(snapshot.latestWeek)} 스냅샷으로 계산을 이어갑니다.
        </div>
      )}

      {/* Returning user banner */}
      {savedDesk && (
        <div className="border border-[#181816] bg-[#fdfbf7] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-semibold text-[#181816]">지난번 저장한 내 책상 ({savedDesk.savedAt})</span>
            <span className="text-[#57534a] ml-2 tabular-nums">
              목 {savedDesk.angleDeg}° ({calcCervicalLoadKg(savedDesk.angleDeg)}kg) · 책상 {savedDesk.deskHeightCm}cm · {getScreenDevice(savedDesk.deviceId).shortLabel}
            </span>
            {angleDeg < savedDesk.angleDeg && (
              <span className="ml-2 font-semibold text-[#1c6b48] tabular-nums">
                지금은 {savedDesk.angleDeg - angleDeg}° 더 펴짐 (-
                {(calcCervicalLoadKg(savedDesk.angleDeg) - loadKg).toFixed(1)}kg)
              </span>
            )}
            {savedDesk.savedWeek !== snapshot.latestWeek && (
              <span className="ml-2 font-semibold text-[#1c6b48]">
                새 측정 주({formatWeekKo(snapshot.latestWeek)}) 갱신됨
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={restoreSavedDesk}
            className="min-h-[36px] px-3 py-1 border border-[#181816] text-[#181816] font-medium hover:bg-[#ede8dc] cursor-pointer"
          >
            불러오기
          </button>
        </div>
      )}

      {/* STEP 1: Neck Angle Measurement & Desk Height */}
      <section aria-labelledby="measure-heading" className="border border-[#181816] bg-[#fdfbf7]">
        <div className="border-b border-[#d7d0c2] px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#ede8dc]/50">
          <h2 id="measure-heading" className="text-sm font-bold tracking-tight text-[#181816]">
            1. 지금 내 목 각도와 책상 높이 재기
          </h2>
          <span className={`text-xs font-semibold px-2 py-0.5 border tabular-nums ${severityBadgeClass}`}>
            {severity.label} · {angleDeg}° / {loadKg}kg
          </span>
        </div>

        {/* Quick presets for 1-tap trial */}
        <div className="border-b border-[#ede8dc] px-4 py-2.5 flex flex-wrap items-center gap-1.5 bg-[#fdfbf7]">
          <span className="text-[11px] font-semibold text-[#787368] mr-1">상황 바로 보기:</span>
          {DESK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setDeviceId(preset.deviceId);
                setDeskHeightCm(preset.deskHeightCm);
                setAngleDeg(preset.angleDeg);
                setActiveCategory(preset.category);
                setMeasuredByCam(false);
              }}
              className="min-h-[34px] px-2.5 py-1 text-xs border border-[#d7d0c2] text-[#181816] hover:border-[#181816] hover:bg-[#ede8dc] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="p-4 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left: Protractor visual + key numbers */}
          <div className="md:col-span-5 space-y-3">
            <NeckAngleDiagram
              angleDeg={angleDeg}
              afterAngleDeg={selectedEval?.sim.afterAngleDeg}
              deskHeightCm={deskHeightCm}
              deviceLabel={device.shortLabel}
              neededLiftCm={lift.neededLiftCm}
              productLiftCm={selectedEval?.product.maxLiftCm ?? 0}
              productName={selectedEval?.product.name}
            />
            <div className="grid grid-cols-3 border-t border-b border-[#d7d0c2] py-2.5 text-center">
              <div>
                <div className="text-[11px] text-[#787368]">목 꺾임</div>
                <div className="text-lg font-bold tabular-nums text-[#181816]">{angleDeg}°</div>
              </div>
              <div className="border-x border-[#d7d0c2]">
                <div className="text-[11px] text-[#787368]">경추 하중</div>
                <div className="text-lg font-bold tabular-nums text-[#c63b29]">{loadKg}kg</div>
              </div>
              <div>
                <div className="text-[11px] text-[#787368]">필요 상승</div>
                <div className="text-lg font-bold tabular-nums text-[#1c6b48]">+{lift.neededLiftCm}cm</div>
              </div>
            </div>
            <p className="text-xs text-[#57534a] leading-relaxed">
              {severity.summary} 지금 목에 2L 생수병 약{" "}
              <strong className="text-[#181816] tabular-nums">{lift.waterBottles2L}병</strong> 무게가 걸려 있으며,
              당장 사기 전이라면 책상 위에 전공책(2.5cm 기준) 약{" "}
              <strong className="text-[#181816] tabular-nums">{lift.booksToStack}권</strong>을 받치면 시선이 펴집니다.
            </p>
          </div>

          {/* Right: Camera meter + Desk height + Screen size */}
          <div className="md:col-span-7 space-y-5">
            <CameraNeckMeter
              angleDeg={angleDeg}
              onAngleChange={(deg, fromCam) => {
                setAngleDeg(deg);
                if (fromCam) setMeasuredByCam(true);
              }}
              demoMode={demoMode}
            />

            {/* Desk height & User height & Screen size */}
            <div className="pt-4 border-t border-[#d7d0c2] space-y-4">
              <div>
                <div className="text-xs font-semibold text-[#181816] mb-2">
                  지금 쓰는 화면 크기 (무게·기본 높이 자동 반영)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SCREEN_DEVICES.map((d) => {
                    const active = d.id === deviceId;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleDeviceChange(d.id)}
                        className={`min-h-[44px] px-3 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#181816] text-[#fdfbf7] border-[#181816]"
                            : "bg-[#fdfbf7] text-[#181816] border-[#d7d0c2] hover:border-[#181816]"
                        }`}
                      >
                        {d.shortLabel}
                        <span className={`ml-1 tabular-nums ${active ? "text-[#d7d0c2]" : "text-[#787368]"}`}>
                          {d.typicalWeightKg}kg
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label htmlFor="desk-height" className="font-semibold text-[#181816]">
                      내 책상 높이
                    </label>
                    <span className="tabular-nums font-bold text-[#181816]">{deskHeightCm}cm</span>
                  </div>
                  <input
                    id="desk-height"
                    type="range"
                    min={65}
                    max={82}
                    step={1}
                    value={deskHeightCm}
                    onChange={(e) => setDeskHeightCm(Number(e.target.value))}
                    className="w-full h-2 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#787368] tabular-nums mt-0.5">
                    <span>65cm (낮음)</span>
                    <span>72cm (표준)</span>
                    <span>82cm (높음)</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label htmlFor="user-height" className="font-semibold text-[#181816]">
                      내 키
                    </label>
                    <span className="tabular-nums font-bold text-[#181816]">{userHeightCm}cm</span>
                  </div>
                  <input
                    id="user-height"
                    type="range"
                    min={150}
                    max={195}
                    step={1}
                    value={userHeightCm}
                    onChange={(e) => setUserHeightCm(Number(e.target.value))}
                    className="w-full h-2 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#787368] tabular-nums mt-0.5">
                    <span>150cm</span>
                    <span>172cm</span>
                    <span>195cm</span>
                  </div>
                </div>
              </div>

              {measuredByCam && (
                <p className="text-[11px] text-[#1c6b48] font-medium">
                  카메라로 측정한 실시간 목 각도({angleDeg}°)를 기준으로 필요 상승 높이를 계산하고 있습니다.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* STEP 2: Filtered AI Recommendations (Size + Cost + Durability + Desk Height) */}
      <section aria-labelledby="recommend-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#181816] pb-3">
          <div>
            <h2 id="recommend-heading" className="text-base font-bold tracking-tight text-[#181816]">
              2. 내 책상({deskHeightCm}cm · {device.shortLabel})에 맞춘 AI 추천 다시 고르기
            </h2>
            <p className="text-xs text-[#57534a] mt-0.5">
              GenRank.com {formatWeekKo(snapshot.latestWeek)} 기준 AI가 자주 권한 제품을 눈높이·내하중·가격으로 재계산했습니다.
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#787368]">정렬:</span>
            {(
              [
                { id: "value", label: "가성비 우선" },
                { id: "durability", label: "오래 쓰기 우선" },
                { id: "ai", label: "AI 언급순" },
              ] as Array<{ id: SortMode; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortMode(s.id)}
                className={`min-h-[36px] px-2.5 py-1 border cursor-pointer ${
                  sortMode === s.id
                    ? "bg-[#181816] text-[#fdfbf7] border-[#181816] font-semibold"
                    : "bg-[#fdfbf7] text-[#57534a] border-[#d7d0c2] hover:border-[#181816]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category tabs + Budget/Durability filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="제품군 선택">
            {CATEGORY_TABS.map((tab) => {
              const active = tab.id === activeCategory;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveCategory(tab.id);
                    setSelectedSlug(null);
                  }}
                  className={`min-h-[44px] px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#181816] text-[#fdfbf7] border-[#181816]"
                      : "bg-[#fdfbf7] text-[#181816] border-[#d7d0c2] hover:border-[#181816]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: "all", label: "전체" },
                { id: "under50k", label: "5만 원 이하" },
                { id: "under200k", label: "20만 원 이하" },
                { id: "warranty3y", label: "보증 3년+" },
              ] as Array<{ id: FilterMode; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`min-h-[36px] px-2.5 py-1 border cursor-pointer ${
                  filterMode === f.id
                    ? "bg-[#ede8dc] text-[#181816] border-[#181816] font-semibold"
                    : "bg-[#fdfbf7] text-[#57534a] border-[#d7d0c2] hover:border-[#181816]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Empty state */}
        {categoryProducts.length === 0 ? (
          <div className="border border-[#d7d0c2] bg-[#fdfbf7] p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#181816]">조건에 맞는 제품 자료가 없습니다.</p>
            <p className="text-xs text-[#57534a]">
              다른 제품군 탭을 고르거나 화면 크기를 변경해 다시 확인해 보세요.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {categoryProducts.map(({ product, sim, durability, yearlyCost }) => {
              const isSelected = selectedEval?.product.slug === product.slug;
              const durabilityColor =
                durability.status === "overload" || durability.status === "too-light"
                  ? "text-[#c63b29] bg-[#faecea] border-[#c63b29]"
                  : durability.status === "tight"
                    ? "text-[#a86812] bg-[#f8f0df] border-[#a86812]"
                    : "text-[#1c6b48] bg-[#e7f3ec] border-[#1c6b48]";

              return (
                <article
                  key={product.slug}
                  onClick={() => setSelectedSlug(product.slug)}
                  className={`border p-4 bg-[#fdfbf7] transition-colors cursor-pointer ${
                    isSelected ? "border-[#181816] ring-1 ring-[#181816]" : "border-[#d7d0c2] hover:border-[#9f9788]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#181816]">{product.name}</h3>
                        <span className="text-xs text-[#57534a] tabular-nums">
                          {snapshot.weeks.length}주 AI 언급 {product.genrankMentions4w}회
                        </span>
                        {product.genrankBestRank && (
                          <span className="text-[11px] px-1.5 py-0.5 bg-[#ede8dc] text-[#181816] tabular-nums">
                            최고 {product.genrankBestRank}위
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#57534a] mt-1">
                        참고가 <strong className="text-[#181816] tabular-nums">{formatKrw(product.priceKrw)}</strong> ·
                        보증 <strong className="text-[#181816] tabular-nums">{product.warrantyYears}년</strong>
                        {" "}(연 환산 {formatKrw(yearlyCost)})
                        {product.springType ? ` · ${product.springType}` : ""}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-[#787368]">적용 후 예상 목 각도</div>
                      <div className="text-base font-bold tabular-nums text-[#181816]">
                        {angleDeg}° →{" "}
                        <span className={sim.reachesEyeLevel ? "text-[#1c6b48]" : "text-[#a86812]"}>
                          {sim.afterAngleDeg}°
                        </span>
                        {sim.savedKg > 0 && (
                          <span className="ml-1.5 text-xs font-semibold text-[#1c6b48]">
                            (-{sim.savedKg}kg)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Key ergonomics + durability verdicts */}
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 border font-medium tabular-nums ${
                        sim.reachesEyeLevel
                          ? "text-[#1c6b48] bg-[#e7f3ec] border-[#1c6b48]"
                          : "text-[#c63b29] bg-[#faecea] border-[#c63b29]"
                      }`}
                    >
                      {sim.reachesEyeLevel
                        ? `눈높이 충족 (최대 +${product.maxLiftCm}cm)`
                        : `높이 ${sim.shortfallCm}cm 부족 (최대 +${product.maxLiftCm}cm)`}
                    </span>

                    {durability.status !== "na" && (
                      <span className={`px-2 py-0.5 border font-medium tabular-nums ${durabilityColor}`}>
                        {durability.label}
                      </span>
                    )}

                    {product.hasElevation === false && (
                      <span className="px-2 py-0.5 border font-medium text-[#c63b29] bg-[#faecea] border-[#c63b29]">
                        기본 스탠드 높이조절 불가 — 모니터암 병행 필요
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-xs text-[#57534a] leading-relaxed">
                    {product.ergonomicsNote} {product.durabilityNote}
                  </p>

                  {/* Action bar */}
                  <div
                    className="mt-3 pt-3 border-t border-[#ede8dc] flex flex-wrap items-center gap-2 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => copyToClipboard(product.searchQuery, `${product.name} 검색어 복사됨`)}
                      className="min-h-[38px] px-3 py-1.5 bg-[#181816] text-[#fdfbf7] font-medium hover:bg-[#302f2b] cursor-pointer"
                    >
                      구매 검색어 복사
                    </button>
                    <Link
                      href={`/item/${product.slug}`}
                      className="min-h-[38px] px-3 py-1.5 border border-[#181816] text-[#181816] font-medium hover:bg-[#ede8dc] inline-flex items-center"
                    >
                      스펙·근거 상세
                    </Link>
                    <a
                      href={product.genrankEntityUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-2.5 py-1.5 text-[#57534a] underline underline-offset-4 hover:text-[#181816] inline-flex items-center"
                    >
                      GenRank.com 원본 ({formatWeekKo(snapshot.latestWeek)})
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Value Combo Insight */}
        {comboComparison && (
          <div className="border border-[#181816] bg-[#ede8dc]/60 p-4 space-y-2">
            <div className="text-xs font-bold text-[#181816]">
              가성비 + 오래 쓰기 조합 비교 ({device.shortLabel} 기준)
            </div>
            <p className="text-xs text-[#57534a] leading-relaxed">
              높이조절 되는 작업용 모니터{" "}
              <strong className="text-[#181816]">{comboComparison.elevMonitor.name}</strong>(
              {formatKrw(comboComparison.elevMonitor.priceKrw)}) 대신, AI가 가성비 1~2위로 권한{" "}
              <strong className="text-[#181816]">{comboComparison.budgetMonitor.name}</strong>(
              {formatKrw(comboComparison.budgetMonitor.priceKrw)})에{" "}
              <strong className="text-[#181816]">{comboComparison.safeArm.name}</strong>(
              {formatKrw(comboComparison.safeArm.priceKrw)})을 묶으면{" "}
              <strong className="text-[#1c6b48] tabular-nums">
                총 {formatKrw(comboComparison.comboPrice)} ({formatKrw(comboComparison.diff)} 절약)
              </strong>
              으로 눈높이 0°와 내하중 여유를 동시에 확보합니다.
            </p>
          </div>
        )}

        {/* Next-step action footer */}
        <div className="border border-[#d7d0c2] bg-[#fdfbf7] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveDesk}
              className="min-h-[44px] px-4 py-2 bg-[#1c6b48] text-[#fdfbf7] text-xs font-semibold hover:bg-[#165539] cursor-pointer"
            >
              {justSaved ? "내 책상 세팅 저장 완료" : "내 책상 세팅 저장 (다음 주 비교용)"}
            </button>
            <button
              type="button"
              onClick={() => copyToClipboard(shareSummaryText, "측정 결과 텍스트 복사됨")}
              className="min-h-[44px] px-3.5 py-2 border border-[#181816] text-[#181816] text-xs font-semibold hover:bg-[#ede8dc] cursor-pointer"
            >
              측정 결과 복사
            </button>
            <button
              type="button"
              onClick={downloadResultCardPng}
              className="min-h-[44px] px-3.5 py-2 border border-[#181816] text-[#181816] text-xs font-semibold hover:bg-[#ede8dc] cursor-pointer"
            >
              결과 카드 PNG 저장
            </button>
            <button
              type="button"
              onClick={downloadWeeklyReminderIcs}
              className="min-h-[44px] px-3.5 py-2 border border-[#9f9788] text-[#181816] text-xs font-medium hover:bg-[#ede8dc] cursor-pointer"
            >
              일요일 재측정 캘린더 알림
            </button>
          </div>
          {copiedText && (
            <span role="status" className="text-xs font-semibold text-[#1c6b48]">
              {copiedText}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
