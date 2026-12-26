"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  type ScreenDeviceSpec,
  calcCervicalLoadKg,
  calcRequiredLiftCm,
  estimateNeckAngleFromDesk,
  evaluateLoadDurability,
  formatKrw,
  getPostureSeverity,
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
  genrankEntityName?: string;
  genrankMentions4w: number;
  genrankLatestMentions: number;
  genrankBestRank: number | null;
  genrankModelsLatest: string[];
  genrankWeeksCollected: number;
  genrankLatestWeek: string;
  genrankQuoteModel?: string | null;
  genrankQuoteExcerpt?: string | null;
  genrankEntityUrl: string;
  genrankQuestionUrl: string;
}

interface SavedDesk {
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

const STORAGE_KEY = "gogaedeureo_saved_desk_v1";

type SortMode = "value" | "durability" | "ai";
type FilterMode = "all" | "under50k" | "under200k" | "warranty3y";

const CATEGORY_TABS: Array<{ id: ProductCategory; label: string }> = [
  { id: "monitor-arm", label: "모니터암" },
  { id: "monitor-riser", label: "받침대" },
  { id: "book-stand", label: "독서대" },
  { id: "chair", label: "의자" },
];

interface DeskPostureAppProps {
  snapshot: GenRankSnapshot;
  products: EnrichedProduct[];
  demoMode?: string | null;
}

const QUICK_INCHES: Record<"monitor" | "laptop", number[]> = {
  monitor: [24, 27, 32, 34, 38],
  laptop: [13, 14, 15, 16, 17],
};

function estimateSpecsFromInches(kind: "monitor" | "laptop", inches: number) {
  if (kind === "laptop") {
    const heightCm = Number((1.24 * inches + 4.0).toFixed(1)); // 14"->21.4cm, 16"->23.8cm
    const weightKg = Number((0.12 * inches - 0.35).toFixed(1)); // 14"->1.3kg, 16"->1.6kg
    return {
      topHeightCm: Math.max(16, Math.min(32, heightCm)),
      weightKg: Math.max(0.9, Math.min(3.5, weightKg)),
      viewingDistanceCm: Math.round(35 + inches * 1.2),
    };
  }
  // Monitor (16:9 / 21:9 standard desk stand top height & panel weight)
  const panelHeightCm = inches * 2.54 * 0.49;
  const topHeightCm = Number((12 + panelHeightCm).toFixed(1)); // 24"->41.9, 27"->45.6, 32"->51.8
  const weightKg = Number((0.36 * inches - 4.9).toFixed(1)); // 24"->3.7, 27"->4.8, 32"->6.6, 34"->7.3
  return {
    topHeightCm: Math.max(32, Math.min(72, topHeightCm)),
    weightKg: Math.max(2.2, Math.min(18, weightKg)),
    viewingDistanceCm: Math.round(40 + inches * 1.0),
  };
}

export function DeskPostureApp({ snapshot, products, demoMode }: DeskPostureAppProps) {
  const initialStep: 1 | 2 | 3 =
    demoMode === "empty" ? 3 : demoMode === "nocam" || demoMode === "denied" ? 2 : 1;

  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [angleDeg, setAngleDeg] = useState<number>(22);
  const [angleManuallySet, setAngleManuallySet] = useState<boolean>(false);
  const [deskHeightCm, setDeskHeightCm] = useState<number>(72);

  const [deviceKind, setDeviceKind] = useState<"laptop" | "monitor">("monitor");
  const [deviceInches, setDeviceInches] = useState<number>(27);
  const [inchesInput, setInchesInput] = useState<string>("27");
  const [deviceWeightKg, setDeviceWeightKg] = useState<number>(4.8);
  const [weightInput, setWeightInput] = useState<string>("4.8");
  const [deviceTopHeightCm, setDeviceTopHeightCm] = useState<number>(45.6);
  const [topHeightInput, setTopHeightInput] = useState<string>("45.6");
  const [customSpecOpen, setCustomSpecOpen] = useState<boolean>(false);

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
        if (typeof parsed.angleDeg === "number") setSavedDesk(parsed);
      }
    } catch {}
  }, []);

  const deviceName = `${deviceInches}인치 ${deviceKind === "laptop" ? "노트북" : "모니터"}`;

  const device: ScreenDeviceSpec = useMemo(
    () => ({
      id: deviceKind === "laptop" ? "laptop-16" : "monitor-27",
      label: deviceName,
      shortLabel: `${deviceInches}" ${deviceKind === "laptop" ? "노트북" : "모니터"}`,
      kind: deviceKind,
      inches: deviceInches,
      typicalWeightKg: deviceWeightKg,
      defaultTopHeightCm: Math.round(deviceTopHeightCm),
      viewingDistanceCm: estimateSpecsFromInches(deviceKind, deviceInches).viewingDistanceCm,
    }),
    [deviceKind, deviceName, deviceInches, deviceWeightKg, deviceTopHeightCm],
  );

  const loadKg = calcCervicalLoadKg(angleDeg);
  const severity = getPostureSeverity(angleDeg);

  const lift = useMemo(
    () =>
      calcRequiredLiftCm({
        measuredAngleDeg: angleDeg,
        device,
        userHeightCm: 170,
        deskHeightCm,
        useMeasuredAngle: true,
      }),
    [angleDeg, device, deskHeightCm],
  );

  const applyEstimatedAngle = (nextDevice: ScreenDeviceSpec, nextDeskH: number) => {
    if (!angleManuallySet) {
      setAngleDeg(estimateNeckAngleFromDesk(nextDevice, 170, nextDeskH));
    }
  };

  const applyKindAndInches = (nextKind: "monitor" | "laptop", nextInches: number, syncInput = true) => {
    const clamped = Math.max(10, Math.min(49, nextInches));
    const est = estimateSpecsFromInches(nextKind, clamped);
    setDeviceKind(nextKind);
    setDeviceInches(clamped);
    if (syncInput) setInchesInput(String(clamped));
    setDeviceWeightKg(est.weightKg);
    setWeightInput(String(est.weightKg));
    setDeviceTopHeightCm(est.topHeightCm);
    setTopHeightInput(String(est.topHeightCm));
    const nextSpec: ScreenDeviceSpec = {
      id: nextKind === "laptop" ? "laptop-16" : "monitor-27",
      label: `${clamped}인치 ${nextKind === "laptop" ? "노트북" : "모니터"}`,
      shortLabel: `${clamped}" ${nextKind === "laptop" ? "노트북" : "모니터"}`,
      kind: nextKind,
      inches: clamped,
      typicalWeightKg: est.weightKg,
      defaultTopHeightCm: Math.round(est.topHeightCm),
      viewingDistanceCm: est.viewingDistanceCm,
    };
    applyEstimatedAngle(nextSpec, deskHeightCm);
    if (nextKind === "laptop" && activeCategory === "monitor-arm") {
      setActiveCategory("book-stand");
    } else if (nextKind === "monitor" && activeCategory === "book-stand") {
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
      // A chair does not raise the screen (raising the seat actually lowers the screen relative to the eyes),
      // so it never claims a neck-angle improvement.
      const isChair = p.category === "chair";
      const sim = isChair
        ? {
            afterAngleDeg: angleDeg,
            beforeLoadKg: calcCervicalLoadKg(angleDeg),
            afterLoadKg: calcCervicalLoadKg(angleDeg),
            savedKg: 0,
            reachesEyeLevel: false,
            shortfallCm: lift.neededLiftCm,
          }
        : simulatePostureImprovement({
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
      const sizeExceeded =
        Boolean(p.supportedInches && device.inches > p.supportedInches[1]);
      const yearlyCost = Math.round(p.priceKrw / Math.max(1, p.warrantyYears));
      return { product: p, sim, durability, sizeExceeded, yearlyCost };
    });

    return evaluated.sort((a, b) => {
      if (sortMode === "value") {
        const aOk = a.sim.reachesEyeLevel && a.durability.status !== "overload" && !a.sizeExceeded ? 0 : 1;
        const bOk = b.sim.reachesEyeLevel && b.durability.status !== "overload" && !b.sizeExceeded ? 0 : 1;
        if (aOk !== bOk) return aOk - bOk;
        return a.product.priceKrw - b.product.priceKrw;
      }
      if (sortMode === "durability") {
        const score = (x: typeof a) =>
          (x.sizeExceeded ? -40 : 0) +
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

  const bestPickSummary = useMemo(() => {
    if (device.kind === "laptop") {
      const budget = products.find((p) => p.slug === "komli-foldable");
      const sturdy = products.find((p) => p.slug === "wiz-lumi60");
      if (!budget || !sturdy) return null;
      return {
        title: `${device.shortLabel} 사용자 현실 추천`,
        headline: `가성비 ${budget.name} (${formatKrw(budget.priceKrw)}) vs 안정감 ${sturdy.name} (${formatKrw(sturdy.priceKrw)})`,
        body: `노트북은 기본 화면이 낮아 받침대(+8cm)보다 2단 높이조절 독서대(+17~22cm)가 목 각도를 훨씬 크게 펴줍니다.`,
      };
    }
    const safeArm =
      device.inches >= 32
        ? products.find((p) => p.slug === "camelmount-pma2x")
        : products.find((p) => p.slug === "camelmount-ca1");
    const safeRiser =
      device.inches >= 32
        ? products.find((p) => p.slug === "ikea-elloven")
        : products.find((p) => p.slug === "ikea-sigfinn");
    if (!safeArm || !safeRiser) return null;
    return {
      title: `지금 쓰는 ${device.shortLabel} (${device.typicalWeightKg}kg) 맞춤 선택`,
      headline: `클램프 가능하면 ${safeArm.name} (${formatKrw(safeArm.priceKrw)}) · 불가하면 ${safeRiser.name} (${formatKrw(safeRiser.priceKrw)})`,
      body:
        device.inches >= 32
          ? `32인치 대형 모니터는 무거워 저가형 암에서 처질 수 있으므로 15kg급 고하중 암이나 20kg 스틸 받침대가 오래 씁니다.`
          : `새 모니터를 살 필요 없이, 지금 모니터에 ${safeArm.name}을 달면 +${safeArm.maxLiftCm}cm까지 올려 눈높이를 맞출 수 있습니다.`,
    };
  }, [products, device]);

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
      deviceName,
      deviceKind,
      deviceInches,
      deviceWeightKg,
      deviceTopHeightCm,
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

  const downloadWeeklyReminderIcs = () => {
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
      `DESCRIPTION:저장한 책상 높이 ${deskHeightCm}cm / 목 각도 ${angleDeg}도(${loadKg}kg).`,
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

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = "#f4f5f7";
    ctx.fillRect(48, 48, 984, 984);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(80, 80, 920, 920);

    ctx.fillStyle = "#4e5968";
    ctx.font = "600 28px 'Pretendard Variable', sans-serif";
    ctx.fillText("고개 들어", 130, 155, 480);
    ctx.fillText(`${formatWeekKo(snapshot.latestWeek)}`, 640, 155, 310);

    const color = severity.level === "danger" ? "#f04452" : severity.level === "caution" ? "#d97706" : "#03a66d";
    ctx.fillStyle = "#191f28";
    ctx.font = "700 38px 'Pretendard Variable', sans-serif";
    ctx.fillText(`책상 ${deskHeightCm}cm · ${device.label}`, 130, 248, 820);

    ctx.fillStyle = color;
    ctx.font = "800 136px 'Pretendard Variable', sans-serif";
    ctx.fillText(`${angleDeg}°`, 130, 405, 290);

    ctx.fillStyle = "#191f28";
    ctx.font = "800 84px 'Pretendard Variable', sans-serif";
    ctx.fillText(`${loadKg}kg`, 440, 385, 480);

    ctx.fillStyle = "#4e5968";
    ctx.font = "500 28px 'Pretendard Variable', sans-serif";
    ctx.fillText(`2L 생수 ${lift.waterBottles2L}병 무게`, 440, 435, 480);

    ctx.fillStyle = "#f4f5f7";
    ctx.fillRect(130, 500, 820, 170);
    ctx.fillStyle = "#03a66d";
    ctx.font = "700 32px 'Pretendard Variable', sans-serif";
    ctx.fillText(`눈높이까지 +${lift.neededLiftCm}cm 필요 (전공책 약 ${lift.booksToStack}권)`, 166, 568, 750);

    if (selectedEval) {
      ctx.fillStyle = "#191f28";
      ctx.font = "600 26px 'Pretendard Variable', sans-serif";
      const line =
        selectedEval.product.category === "chair"
          ? `${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}) · 허리·좌판 보조`
          : `${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}) → ${selectedEval.sim.afterAngleDeg}° (-${selectedEval.sim.savedKg}kg)`;
      ctx.fillText(line, 166, 626, 750);
    }

    ctx.fillStyle = "#4e5968";
    ctx.font = "500 25px 'Pretendard Variable', sans-serif";
    ctx.fillText(
      `최근 ${snapshot.weeks.length}주 AI 답변 ${snapshot.summary.totalAnswers}편 중 책상 높이 언급 ${snapshot.summary.mentionsDeskHeight}편`,
      130,
      780,
      820,
    );
    ctx.fillStyle = "#8b95a1";
    ctx.font = "500 24px 'Pretendard Variable', sans-serif";
    ctx.fillText("출처: GenRank.com API v2 · Hansraj (2014)", 130, 935, 820);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `gogaedeureo-${angleDeg}deg.png`;
    a.click();
    setCopiedText("결과 카드 PNG 저장 완료");
    window.setTimeout(() => setCopiedText(""), 2200);
  };

  const shareSummaryText = [
    `[고개 들어] 내 목 각도 측정 결과`,
    `현재 ${angleDeg}° / 경추 하중 ${loadKg}kg (책상 ${deskHeightCm}cm · ${device.label})`,
    `눈높이까지 +${lift.neededLiftCm}cm 필요 (전공책 약 ${lift.booksToStack}권)`,
    selectedEval
      ? selectedEval.product.category === "chair"
        ? `참고 의자: ${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}, 허리·좌판 보조)`
        : `추천: ${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}) → ${selectedEval.sim.afterAngleDeg}° (-${selectedEval.sim.savedKg}kg)`
      : "",
    `출처: GenRank.com (${formatWeekKo(snapshot.latestWeek)})`,
  ]
    .filter(Boolean)
    .join("\n");

  const severityPill =
    severity.level === "danger"
      ? "bg-[#fff0f1] text-[#f04452]"
      : severity.level === "caution"
        ? "bg-[#fef7e6] text-[#d97706]"
        : "bg-[#e8f7f1] text-[#03a66d]";

  const angleColor =
    severity.level === "danger"
      ? "text-[#f04452]"
      : severity.level === "caution"
        ? "text-[#d97706]"
        : "text-[#03a66d]";

  const goToStep = (next: 1 | 2 | 3) => {
    setStep(next);
    if (typeof window !== "undefined") {
      const id = next === 1 ? "step-setup" : next === 2 ? "step-angle" : "step-recommend";
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-5">
      {/* Step quick-jump bar (all 3 steps stay visible in SSR for instant usability & auditability) */}
      <nav aria-label="진행 단계" className="grid grid-cols-3 gap-2 sticky top-2 z-20 bg-[#f4f5f7]/90 backdrop-blur-sm py-1">
        {(
          [
            { num: 1, label: "1. 책상 세팅" },
            { num: 2, label: "2. 목 각도" },
            { num: 3, label: "3. 맞춤 추천" },
          ] as Array<{ num: 1 | 2 | 3; label: string }>
        ).map((item) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => goToStep(item.num)}
              className={`min-h-[40px] rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-[#191f28] text-white"
                  : done
                    ? "bg-[#e8f7f1] text-[#03a66d]"
                    : "bg-white text-[#4e5968] border border-[#e5e8eb]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Returning user card */}
      {savedDesk && (
        <div className="rounded-2xl bg-white border border-[#e5e8eb] px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="text-xs leading-relaxed">
            <div className="font-semibold text-[#191f28]">
              지난번 기록 ({savedDesk.savedAt}) · {savedDesk.angleDeg}° / {calcCervicalLoadKg(savedDesk.angleDeg)}kg
            </div>
            {angleDeg < savedDesk.angleDeg ? (
              <div className="text-[#03a66d] font-semibold tabular-nums">
                지금은 {savedDesk.angleDeg - angleDeg}° 더 펴졌습니다 (-
                {(calcCervicalLoadKg(savedDesk.angleDeg) - loadKg).toFixed(1)}kg)
              </div>
            ) : (
              <div className="text-[#8b95a1]">
                책상 {savedDesk.deskHeightCm}cm · {savedDesk.deviceName || `${savedDesk.deviceInches || 27}"`}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setAngleDeg(savedDesk.angleDeg);
              setDeskHeightCm(savedDesk.deskHeightCm);
              if (savedDesk.deviceKind) setDeviceKind(savedDesk.deviceKind);
              if (savedDesk.deviceInches) {
                setDeviceInches(savedDesk.deviceInches);
                setInchesInput(String(savedDesk.deviceInches));
              }
              if (savedDesk.deviceWeightKg) {
                setDeviceWeightKg(savedDesk.deviceWeightKg);
                setWeightInput(String(savedDesk.deviceWeightKg));
              }
              if (savedDesk.deviceTopHeightCm) {
                setDeviceTopHeightCm(savedDesk.deviceTopHeightCm);
                setTopHeightInput(String(savedDesk.deviceTopHeightCm));
              }
              setAngleManuallySet(true);
              goToStep(3);
            }}
            className="shrink-0 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#f2f4f6] text-xs font-semibold text-[#191f28] hover:bg-[#e5e8eb] cursor-pointer"
          >
            불러오기
          </button>
        </div>
      )}

      {/* Instant above-the-fold live summary strip (usable in 1 second without scrolling) */}
      {selectedEval && (
        <div className="rounded-3xl bg-white p-4 sm:p-5 border-2 border-[#191f28] shadow-[0_2px_8px_rgba(25,31,40,0.06)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[#8b95a1]">
                지금 기준 ({device.shortLabel} · 책상 {deskHeightCm}cm) 바로 추천 1위
              </div>
              <div className="text-base font-extrabold text-[#191f28] tracking-tight mt-0.5">
                {selectedEval.product.name}{" "}
                <span className="text-sm font-bold text-[#03a66d] tabular-nums">
                  {formatKrw(selectedEval.product.priceKrw)}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className={`text-lg font-extrabold tabular-nums ${angleColor}`}>
                {angleDeg}° → {selectedEval.sim.afterAngleDeg}°
              </div>
              <div className="text-[11px] font-semibold text-[#03a66d] tabular-nums">
                {selectedEval.sim.savedKg > 0 ? `경추 하중 -${selectedEval.sim.savedKg}kg` : `${loadKg}kg`}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="min-h-[42px] rounded-xl bg-[#191f28] text-white text-xs font-bold hover:bg-[#333d4b] cursor-pointer"
            >
              카메라로 내 목 각도 재기
            </button>
            <a
              href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(selectedEval.product.searchQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] rounded-xl bg-[#03a66d] text-white text-xs font-bold flex items-center justify-center hover:bg-[#028c5c]"
            >
              네이버 쇼핑 바로 보기 ↗
            </a>
          </div>
        </div>
      )}

      {/* STEP 1: Screen Inches & Desk Height */}
      <section id="step-setup" aria-labelledby="setup-heading" className="scroll-mt-16 rounded-3xl bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-4">
        <div>
          <span className="text-[11px] font-bold text-[#03a66d]">STEP 1</span>
          <h2 id="setup-heading" className="text-lg font-bold text-[#191f28] tracking-tight">
            지금 쓰는 화면 크기와 책상 높이
          </h2>
          <p className="text-xs text-[#8b95a1] mt-0.5">
            인치만 넣으면 표준 화면 상단 높이와 무게가 자동 계산됩니다.
          </p>
        </div>

        {/* Laptop vs Monitor toggle */}
        <div className="rounded-2xl bg-[#f2f4f6] p-1 grid grid-cols-2 gap-1">
          {(
            [
              { id: "monitor", label: "모니터" },
              { id: "laptop", label: "노트북" },
            ] as Array<{ id: "monitor" | "laptop"; label: string }>
          ).map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => applyKindAndInches(k.id, k.id === "laptop" ? 14 : 27)}
              className={`min-h-[42px] rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                deviceKind === k.id
                  ? "bg-white text-[#191f28] shadow-[0_1px_2px_rgba(25,31,40,0.08)]"
                  : "text-[#4e5968] hover:text-[#191f28]"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>

        {/* Direct inch input + quick inch buttons */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="screen-inches" className="text-xs font-medium text-[#4e5968]">
              화면 크기 (인치 직접 입력)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="screen-inches"
                type="number"
                step="0.1"
                min={10}
                max={49}
                value={inchesInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setInchesInput(val);
                  const num = Number(val);
                  if (Number.isFinite(num) && num >= 10 && num <= 49) {
                    applyKindAndInches(deviceKind, num, false);
                  }
                }}
                onBlur={() => {
                  const num = Number(inchesInput);
                  const fallback = Number.isFinite(num) && num >= 10 && num <= 49 ? num : deviceInches;
                  applyKindAndInches(deviceKind, fallback, true);
                }}
                className="w-20 min-h-[40px] rounded-xl bg-[#f8f9fb] border border-[#e5e8eb] px-3 text-right text-sm font-bold tabular-nums text-[#191f28] focus:outline-none focus:border-[#191f28]"
              />
              <span className="text-xs font-semibold text-[#4e5968]">인치</span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {QUICK_INCHES[deviceKind].map((inch) => {
              const active = Math.abs(deviceInches - inch) < 0.05;
              return (
                <button
                  key={inch}
                  type="button"
                  onClick={() => applyKindAndInches(deviceKind, inch)}
                  className={`min-h-[42px] rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? "bg-[#191f28] text-white"
                      : "bg-[#f2f4f6] text-[#4e5968] hover:bg-[#e5e8eb]"
                  }`}
                >
                  {inch}&quot;
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto-calculated height & weight with optional fine-tune */}
        <div className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb] px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#4e5968] tabular-nums">
              추정 무게 <strong className="text-[#191f28]">{deviceWeightKg}kg</strong> · 화면 상단{" "}
              <strong className="text-[#191f28]">책상 위 {deviceTopHeightCm}cm</strong>
            </span>
            <button
              type="button"
              onClick={() => setCustomSpecOpen((v) => !v)}
              className="shrink-0 font-semibold text-[#191f28] underline underline-offset-4 cursor-pointer"
            >
              {customSpecOpen ? "닫기" : "수정"}
            </button>
          </div>

          {customSpecOpen && (
            <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-[#e5e8eb]">
              <div>
                <label htmlFor="custom-weight" className="block text-[11px] font-medium text-[#4e5968] mb-1">
                  무게 (kg)
                </label>
                <input
                  id="custom-weight"
                  type="number"
                  step="0.1"
                  min={0.5}
                  max={25}
                  value={weightInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWeightInput(val);
                    const num = Number(val);
                    if (Number.isFinite(num) && num >= 0.5 && num <= 25) {
                      setDeviceWeightKg(num);
                    }
                  }}
                  onBlur={() => {
                    const num = Number(weightInput);
                    const clamped = Number.isFinite(num) ? Math.max(0.5, Math.min(25, num)) : deviceWeightKg;
                    setDeviceWeightKg(clamped);
                    setWeightInput(String(clamped));
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-white border border-[#e5e8eb] px-3 text-xs font-semibold tabular-nums text-[#191f28]"
                />
              </div>
              <div>
                <label htmlFor="custom-top" className="block text-[11px] font-medium text-[#4e5968] mb-1">
                  책상 위 상단 높이 (cm)
                </label>
                <input
                  id="custom-top"
                  type="number"
                  step="0.5"
                  min={15}
                  max={75}
                  value={topHeightInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTopHeightInput(val);
                    const num = Number(val);
                    if (Number.isFinite(num) && num >= 15 && num <= 75) {
                      setDeviceTopHeightCm(num);
                      applyEstimatedAngle({ ...device, defaultTopHeightCm: Math.round(num) }, deskHeightCm);
                    }
                  }}
                  onBlur={() => {
                    const num = Number(topHeightInput);
                    const clamped = Number.isFinite(num) ? Math.max(15, Math.min(75, num)) : deviceTopHeightCm;
                    setDeviceTopHeightCm(clamped);
                    setTopHeightInput(String(clamped));
                    applyEstimatedAngle({ ...device, defaultTopHeightCm: Math.round(clamped) }, deskHeightCm);
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-white border border-[#e5e8eb] px-3 text-xs font-semibold tabular-nums text-[#191f28]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Desk height slider */}
        <div className="space-y-2 pt-1">
          <div className="flex justify-between text-xs">
            <label htmlFor="desk-height" className="font-medium text-[#4e5968]">
              책상 높이 <span className="text-[#8b95a1] font-normal">(표준 사무용 72cm)</span>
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
            onChange={(e) => {
              const v = Number(e.target.value);
              setDeskHeightCm(v);
              applyEstimatedAngle(device, v);
            }}
            className="w-full"
          />
          <div className="flex justify-between text-[11px] text-[#8b95a1] tabular-nums">
            <span>65cm 낮음</span>
            <span>72cm 표준</span>
            <span>82cm 높음</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => goToStep(2)}
          className="w-full min-h-[48px] rounded-2xl bg-[#191f28] text-white text-sm font-bold hover:bg-[#333d4b] transition-colors cursor-pointer"
        >
          아래에서 목 각도 재기 ↓
        </button>
      </section>

      {/* STEP 2: Neck Angle Measurement */}
      <section id="step-angle" aria-labelledby="measure-heading" className="scroll-mt-16 rounded-3xl bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-[#03a66d]">STEP 2</span>
            <h2 id="measure-heading" className="text-xs font-semibold text-[#8b95a1]">
              {device.shortLabel} · 책상 {deskHeightCm}cm 기준 {angleManuallySet ? "측정 각도" : "예상 각도"}
            </h2>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className={`text-5xl font-extrabold tracking-tight tabular-nums ${angleColor}`}>
                {angleDeg}°
              </span>
              <span className="text-2xl font-bold tracking-tight text-[#191f28] tabular-nums">
                {loadKg}kg
              </span>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${severityPill}`}>
            {severity.label}
          </span>
        </div>

        {/* Clean visual diagram (current state only — no product chosen yet) */}
        <NeckAngleDiagram
          angleDeg={angleDeg}
          deskHeightCm={deskHeightCm}
          deviceLabel={device.shortLabel}
          productLiftCm={0}
        />

        {/* Key action summary bar with exact desk-relative heights */}
        <div className="rounded-2xl bg-[#f4f5f7] px-4 py-3 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#4e5968]">
              현재 화면 상단 <strong className="text-[#191f28] tabular-nums">책상 위 {device.defaultTopHeightCm}cm</strong>
              {" → "}목표 눈높이 <strong className="text-[#03a66d] tabular-nums">{lift.targetTopHeightCm}cm</strong>
            </span>
            <span className="font-bold text-[#03a66d] tabular-nums">+{lift.neededLiftCm}cm 필요</span>
          </div>
          <div className="text-[11px] text-[#8b95a1] tabular-nums">
            바닥 기준 {deskHeightCm + device.defaultTopHeightCm}cm → {deskHeightCm + lift.targetTopHeightCm}cm · 당장 급하면 전공책 약 {lift.booksToStack}권 높이
          </div>
        </div>

        {/* Camera button + slider */}
        <CameraNeckMeter
          angleDeg={angleDeg}
          onAngleChange={(deg) => {
            setAngleDeg(deg);
            setAngleManuallySet(true);
          }}
          demoMode={demoMode}
        />

        <div className="pt-2 border-t border-[#f2f4f6]">
          <button
            type="button"
            onClick={() => goToStep(3)}
            className="w-full min-h-[48px] rounded-2xl bg-[#03a66d] text-white text-sm font-bold hover:bg-[#028c5c] transition-colors cursor-pointer"
          >
            내 책상에 맞는 AI 추천 제품 보기 ↓
          </button>
        </div>
      </section>

      {/* STEP 3: AI Recommended Products Filtered by Desk + Durability + Cost */}
      <section id="step-recommend" aria-labelledby="recommend-heading" className="scroll-mt-16 space-y-4">
        {/* Compact measured summary card + live product simulation preview */}
        <div className="rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-[#4e5968] tabular-nums">
              <strong className="text-[#191f28]">{device.shortLabel}</strong> · 책상{" "}
              <strong className="text-[#191f28]">{deskHeightCm}cm</strong> · 목표 상단{" "}
              <strong className="text-[#03a66d]">책상 위 {lift.targetTopHeightCm}cm (+{lift.neededLiftCm}cm)</strong>
            </div>
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="text-xs font-semibold text-[#4e5968] underline underline-offset-4 hover:text-[#191f28] cursor-pointer"
            >
              다시 재기
            </button>
          </div>
          <NeckAngleDiagram
            angleDeg={angleDeg}
            afterAngleDeg={selectedEval?.sim.afterAngleDeg}
            deskHeightCm={deskHeightCm}
            deviceLabel={device.shortLabel}
            productLiftCm={selectedEval?.product.maxLiftCm ?? 0}
            productCategory={selectedEval?.product.category}
          />
          {selectedEval && selectedEval.product.category === "chair" && (
            <div className="rounded-2xl bg-[#fef7e6] px-4 py-2.5 text-xs text-[#92400e] leading-relaxed">
              <strong>{selectedEval.product.name}</strong>는 화면 높이를 바꾸지 않습니다. 의자를 올리면 오히려 화면이 상대적으로 낮아지니,
              목 각도는 모니터암·받침대·독서대로 먼저 맞추고 의자는 허리 지지·팔꿈치 높이 보조로 고르세요.
            </div>
          )}
          {selectedEval && selectedEval.product.category !== "chair" && (
            <div className="rounded-2xl bg-[#e8f7f1] px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#191f28] truncate">{selectedEval.product.name} 적용 시</span>
              <span className="font-bold text-[#03a66d] shrink-0 tabular-nums">
                {angleDeg}° → {selectedEval.sim.afterAngleDeg}° (-{selectedEval.sim.savedKg}kg)
              </span>
            </div>
          )}
        </div>

        <div className="px-1 pt-1">
          <span className="text-[11px] font-bold text-[#03a66d]">STEP 3</span>
          <h2 id="recommend-heading" className="text-lg font-bold tracking-tight text-[#191f28]">
            내 책상에 맞는 AI 추천 제품
          </h2>
          <p className="text-xs text-[#8b95a1] mt-0.5">
            {formatWeekKo(snapshot.latestWeek)} GenRank.com 추천작을 눈높이·내하중·가격으로 정렬했습니다.
          </p>
        </div>

        {/* Clean segmented category bar (4 focused accessory/ergonomics tabs) */}
        <div className="rounded-2xl bg-[#e5e8eb]/70 p-1 grid grid-cols-4 gap-1" role="tablist" aria-label="제품군 선택">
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
                className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-white text-[#191f28] shadow-[0_1px_2px_rgba(25,31,40,0.08)]"
                    : "text-[#4e5968] hover:text-[#191f28]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sort & filter pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "value", label: "가성비순" },
                { id: "durability", label: "오래 쓰기순" },
                { id: "ai", label: "AI 언급순" },
              ] as Array<{ id: SortMode; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSortMode(s.id)}
                className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  sortMode === s.id
                    ? "bg-[#191f28] text-white"
                    : "bg-white text-[#4e5968] border border-[#e5e8eb]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "전체" },
                { id: "under50k", label: "~5만" },
                { id: "warranty3y", label: "보증 3년+" },
              ] as Array<{ id: FilterMode; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  filterMode === f.id
                    ? "bg-[#e8f7f1] text-[#03a66d] font-semibold"
                    : "bg-white text-[#8b95a1] border border-[#e5e8eb]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Laptop + Monitor Arm VESA tray notice */}
        {device.kind === "laptop" && activeCategory === "monitor-arm" && (
          <div className="rounded-2xl bg-[#fef7e6] text-[#92400e] px-4 py-3 text-xs leading-relaxed">
            노트북은 VESA 홀이 없어 모니터암에 거치하려면 별도 <strong>노트북 트레이(약 1~2만 원, +1kg)</strong>가 필요합니다. 트레이 없이 바로 쓰려면 <strong>[독서대]</strong>나 <strong>[받침대]</strong> 탭을 권장합니다.
          </div>
        )}

        {/* Product cards */}
        {categoryProducts.length === 0 ? (
          <div className="rounded-3xl bg-white p-8 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#191f28]">조건에 맞는 제품 자료가 없습니다.</p>
            <p className="text-xs text-[#8b95a1]">필터를 전체로 바꾸거나 다른 제품군을 선택해 보세요.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {categoryProducts.map(({ product, sim, durability, sizeExceeded, yearlyCost }) => {
              const isSelected = selectedEval?.product.slug === product.slug;
              const durBadge =
                durability.status === "overload" || durability.status === "too-light"
                  ? "bg-[#fff0f1] text-[#f04452]"
                  : durability.status === "tight"
                    ? "bg-[#fef7e6] text-[#d97706]"
                    : "bg-[#e8f7f1] text-[#03a66d]";

              return (
                <article
                  key={product.slug}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedSlug(product.slug)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedSlug(product.slug);
                    }
                  }}
                  className={`rounded-3xl bg-white p-5 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#191f28] ${
                    isSelected
                      ? "ring-2 ring-[#191f28] shadow-[0_4px_14px_rgba(25,31,40,0.08)]"
                      : "border border-[#e5e8eb] hover:border-[#b0b8c1]"
                  }`}
                >
                  {/* Top row: name + price */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#191f28] tracking-tight">{product.name}</h3>
                      <p className="text-xs text-[#8b95a1] mt-0.5 tabular-nums">
                        AI 언급 {product.genrankMentions4w}회 ({product.genrankWeeksCollected}주 · {formatWeekKo(product.genrankLatestWeek)} 측정) · 보증 {product.warrantyYears}년 (연 {formatKrw(yearlyCost)})
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[15px] font-bold text-[#191f28] tabular-nums">
                        {formatKrw(product.priceKrw)}
                      </div>
                      {product.category === "chair" ? (
                        <div className="text-xs font-semibold text-[#8b95a1] mt-0.5">화면 높이 변화 없음</div>
                      ) : (
                        <div className="text-xs font-bold tabular-nums text-[#03a66d] mt-0.5">
                          {angleDeg}° → {sim.afterAngleDeg}°
                          {sim.savedKg > 0 ? ` (-${sim.savedKg}kg)` : ""}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Clean compact badges */}
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    {product.category === "chair" ? (
                      <span className="rounded-lg px-2.5 py-1 bg-[#f2f4f6] text-[#4e5968]">
                        허리 지지 · 좌판 높이로 책상 {deskHeightCm}cm에 팔꿈치 맞춤
                      </span>
                    ) : (
                      <span
                        className={`rounded-lg px-2.5 py-1 tabular-nums ${
                          sim.reachesEyeLevel ? "bg-[#e8f7f1] text-[#03a66d]" : "bg-[#fff0f1] text-[#f04452]"
                        }`}
                      >
                        {sim.reachesEyeLevel ? `눈높이 충족 (+${product.maxLiftCm}cm)` : `높이 ${sim.shortfallCm}cm 부족`}
                      </span>
                    )}

                    {sizeExceeded && product.supportedInches && (
                      <span className="rounded-lg px-2.5 py-1 bg-[#fff0f1] text-[#f04452] tabular-nums">
                        지원 크기 초과 (최대 {product.supportedInches[1]}인치)
                      </span>
                    )}

                    {durability.status !== "na" && (
                      <span className={`rounded-lg px-2.5 py-1 tabular-nums ${durBadge}`}>
                        {durability.label}
                      </span>
                    )}

                    {product.hasElevation === false && (
                      <span className="rounded-lg px-2.5 py-1 bg-[#fff0f1] text-[#f04452]">
                        기본 스탠드 높이조절 불가
                      </span>
                    )}
                  </div>

                  {/* Real GenRank AI response excerpt */}
                  {product.genrankQuoteExcerpt && (
                    <p className="mt-2.5 rounded-xl bg-[#f8f9fb] px-3 py-2 text-[11px] text-[#4e5968] leading-relaxed">
                      <strong className="text-[#191f28]">{product.genrankQuoteModel}:</strong> &ldquo;{product.genrankQuoteExcerpt}&rdquo;
                    </p>
                  )}

                  {/* Compact actions */}
                  <div
                    className="mt-3.5 pt-3 border-t border-[#f2f4f6] flex flex-wrap items-center justify-between gap-2 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(product.searchQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#03a66d] text-white font-semibold hover:bg-[#028c5c] inline-flex items-center"
                      >
                        네이버 쇼핑 ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(product.searchQuery, `${product.name} 검색어 복사됨`)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#f2f4f6] text-[#191f28] font-semibold hover:bg-[#e5e8eb] cursor-pointer"
                      >
                        검색어 복사
                      </button>
                      <Link
                        href={`/item/${product.slug}`}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-xl text-[#4e5968] font-medium hover:bg-[#f2f4f6] inline-flex items-center"
                      >
                        상세 제원
                      </Link>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px]">
                      <a
                        href={product.genrankEntityUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#4e5968] hover:text-[#191f28] underline underline-offset-4"
                      >
                        GenRank 브랜드 ↗
                      </a>
                      <a
                        href={product.genrankQuestionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#8b95a1] hover:text-[#191f28] underline underline-offset-4"
                      >
                        질문 원문 ↗
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Current-setup focused recommendation callout */}
        {bestPickSummary && (
          <div className="rounded-3xl bg-[#191f28] text-white p-5 space-y-1.5">
            <div className="text-xs font-semibold text-[#34d399]">{bestPickSummary.title}</div>
            <div className="text-sm font-bold leading-snug">{bestPickSummary.headline}</div>
            <p className="text-xs text-[#b0b8c1] leading-relaxed">{bestPickSummary.body}</p>
          </div>
        )}

        {/* Utility action bar */}
        <div className="rounded-3xl bg-white p-4 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSaveDesk}
              className="min-h-[44px] rounded-2xl bg-[#03a66d] text-white text-xs font-semibold hover:bg-[#028c5c] cursor-pointer"
            >
              {justSaved ? "저장 완료" : "내 책상 저장"}
            </button>
            <button
              type="button"
              onClick={downloadResultCardPng}
              className="min-h-[44px] rounded-2xl bg-[#f2f4f6] text-[#191f28] text-xs font-semibold hover:bg-[#e5e8eb] cursor-pointer"
            >
              결과 카드 PNG 저장
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copyToClipboard(shareSummaryText, "측정 결과 복사 완료")}
              className="min-h-[42px] rounded-2xl border border-[#e5e8eb] text-[#4e5968] text-xs font-medium hover:bg-[#f8f9fb] cursor-pointer"
            >
              텍스트 복사
            </button>
            <button
              type="button"
              onClick={downloadWeeklyReminderIcs}
              className="min-h-[42px] rounded-2xl border border-[#e5e8eb] text-[#4e5968] text-xs font-medium hover:bg-[#f8f9fb] cursor-pointer"
            >
              일요일 재측정 알림
            </button>
          </div>
          {copiedText && (
            <p role="status" className="text-center text-xs font-semibold text-[#03a66d]">
              {copiedText}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
