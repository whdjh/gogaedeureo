"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import type { CrossCompatibilityReport, ProductCategory } from "@/lib/products";
import { formatWeekKo, type GenRankSnapshot } from "@/lib/genrank-data";
import { NeckBottleCanvas } from "./NeckBottleCanvas";
import { CameraNeckMeter } from "./CameraNeckMeter";
import { DeskSetupBar } from "./DeskSetupBar";
import { PrescriptionCard, type EvaluatedProduct } from "./PrescriptionCard";
import { PostureHistoryBar, type PostureHistoryEntry, type SavedDesk } from "./PostureHistoryBar";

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

const STORAGE_KEY = "gogaedeureo_saved_desk_v1";
const HISTORY_STORAGE_KEY = "gogaedeureo_history_v2";

type FilterMode = "all" | "under50k" | "warranty3y";

const CATEGORY_TABS: Array<{ id: ProductCategory; label: string }> = [
  { id: "monitor-arm", label: "모니터암" },
  { id: "monitor-riser", label: "받침대" },
  { id: "book-stand", label: "독서대" },
  { id: "chair", label: "의자" },
];

interface DeskPostureAppProps {
  snapshot: GenRankSnapshot;
  products: EnrichedProduct[];
  matrix: CrossCompatibilityReport;
  demoMode?: string | null;
}

function estimateSpecsFromInches(kind: "monitor" | "laptop", inches: number) {
  if (kind === "laptop") {
    const heightCm = Number((1.24 * inches + 4.0).toFixed(1));
    const weightKg = Number((0.12 * inches - 0.35).toFixed(1));
    return {
      topHeightCm: Math.max(16, Math.min(32, heightCm)),
      weightKg: Math.max(0.9, Math.min(3.5, weightKg)),
      viewingDistanceCm: Math.round(35 + inches * 1.2),
    };
  }
  const panelHeightCm = inches * 2.54 * 0.49;
  const topHeightCm = Number((12 + panelHeightCm).toFixed(1));
  const weightKg = Number((0.36 * inches - 4.9).toFixed(1));
  return {
    topHeightCm: Math.max(32, Math.min(72, topHeightCm)),
    weightKg: Math.max(2.2, Math.min(18, weightKg)),
    viewingDistanceCm: Math.round(40 + inches * 1.0),
  };
}

export function DeskPostureApp({ snapshot, products, matrix, demoMode }: DeskPostureAppProps) {
  const [angleDeg, setAngleDeg] = useState<number>(28);
  const [angleManuallySet, setAngleManuallySet] = useState<boolean>(false);
  const [deskHeightCm, setDeskHeightCm] = useState<number>(72);
  const [setupOpen, setSetupOpen] = useState<boolean>(false);

  const [deviceKind, setDeviceKind] = useState<"laptop" | "monitor">("monitor");
  const [deviceInches, setDeviceInches] = useState<number>(27);
  const [inchesInput, setInchesInput] = useState<string>("27");
  const [deviceWeightKg, setDeviceWeightKg] = useState<number>(4.8);
  const [weightInput, setWeightInput] = useState<string>("4.8");
  const [deviceTopHeightCm, setDeviceTopHeightCm] = useState<number>(45.6);
  const [topHeightInput, setTopHeightInput] = useState<string>("45.6");
  const [customSpecOpen, setCustomSpecOpen] = useState<boolean>(false);

  const [activeCategory, setActiveCategory] = useState<ProductCategory>("monitor-arm");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [previewApplied, setPreviewApplied] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<string>("");
  const [savedDesk, setSavedDesk] = useState<SavedDesk | null>(null);
  const [history, setHistory] = useState<PostureHistoryEntry[]>([]);
  const [justSaved, setJustSaved] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);

  const [liveProducts, setLiveProducts] = useState<EnrichedProduct[]>(products);
  const [apiStatus, setApiStatus] = useState<"idle" | "loading" | "slow" | "error" | "empty" | "ok">("idle");
  const [apiMessage, setApiMessage] = useState<string>("");

  const checkLatestSnapshot = async (simulate?: "slow" | "error" | "empty") => {
    setApiStatus("loading");
    setApiMessage("최신 GenRank.com 측정 주 자료를 확인하는 중입니다…");
    const controller = new AbortController();
    const slowTimer = window.setTimeout(() => {
      setApiStatus("slow");
      setApiMessage(
        `응답이 3초를 넘고 있습니다. 저장된 ${formatWeekKo(snapshot.latestWeek)} 자료로 먼저 보여 드립니다.`,
      );
    }, 2500);
    const abortTimer = window.setTimeout(() => controller.abort(), 8000);

    try {
      const qs = simulate ? `?simulate=${simulate}` : "";
      const res = await fetch(`/api/genrank${qs}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || `HTTP ${res.status} 오류로 최신 자료를 불러오지 못했습니다.`);
      }
      const data = (await res.json()) as {
        latestWeek: string;
        totalAnswers: number;
        products: EnrichedProduct[];
      };
      if (!Array.isArray(data.products) || data.products.length === 0) {
        setLiveProducts([]);
        setApiStatus("empty");
        setApiMessage("조건에 맞는 제품 자료가 없습니다. 전체 처방으로 되돌릴 수 있습니다.");
        return;
      }
      setLiveProducts(data.products);
      setApiStatus("ok");
      setApiMessage(`${formatWeekKo(data.latestWeek)} 기준 ${data.totalAnswers}편 최신 자료 확인 완료`);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "AbortError"
          ? "요청 시간이 초과되었습니다. 저장된 스냅샷으로 계산을 이어갑니다."
          : err instanceof Error
            ? err.message
            : "GenRank.com 최신 자료 요청에 실패했습니다.";
      setApiStatus("error");
      setApiMessage(msg);
    } finally {
      window.clearTimeout(slowTimer);
      window.clearTimeout(abortTimer);
    }
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDesk;
        if (typeof parsed.angleDeg === "number") setSavedDesk(parsed);
      }
      const rawHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (rawHistory) {
        const parsedHistory = JSON.parse(rawHistory) as PostureHistoryEntry[];
        if (Array.isArray(parsedHistory)) setHistory(parsedHistory.slice(0, 10));
      } else if (raw) {
        const parsed = JSON.parse(raw) as SavedDesk;
        if (typeof parsed.angleDeg === "number") {
          setHistory([
            {
              angleDeg: parsed.angleDeg,
              loadKg: calcCervicalLoadKg(parsed.angleDeg),
              deskHeightCm: parsed.deskHeightCm,
              deviceName: parsed.deviceName,
              savedAt: parsed.savedAt,
              savedWeek: parsed.savedWeek,
            },
          ]);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 360);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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

  const categoryProducts: EvaluatedProduct[] = useMemo(() => {
    if (demoMode === "empty") return [];
    const filtered = liveProducts.filter((p) => {
      if (p.category !== activeCategory) return false;
      if (filterMode === "under50k") return p.priceKrw <= 50000;
      if (filterMode === "warranty3y") return p.warrantyYears >= 3;
      return true;
    });

    const evaluated: EvaluatedProduct[] = filtered.map((p) => {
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
      const sizeExceeded = Boolean(p.supportedInches && device.inches > p.supportedInches[1]);
      const yearlyCost = Math.round(p.priceKrw / Math.max(1, p.warrantyYears));
      return { product: p, sim, durability, sizeExceeded, yearlyCost };
    });

    // Prescription-first ordering: safe fit (reaches eye level + no overload + no size overflow) first, then cost-efficiency
    return evaluated.sort((a, b) => {
      const aSafe = a.sim.reachesEyeLevel && a.durability.status !== "overload" && !a.sizeExceeded ? 0 : 1;
      const bSafe = b.sim.reachesEyeLevel && b.durability.status !== "overload" && !b.sizeExceeded ? 0 : 1;
      if (aSafe !== bSafe) return aSafe - bSafe;
      return a.product.priceKrw - b.product.priceKrw;
    });
  }, [liveProducts, activeCategory, angleDeg, lift.neededLiftCm, device, filterMode, demoMode]);

  const selectedEval =
    categoryProducts.find((x) => x.product.slug === selectedSlug) || categoryProducts[0] || null;
  const alternativeProducts = categoryProducts.filter((x) => x.product.slug !== selectedEval?.product.slug);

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
    const today = new Date().toISOString().slice(0, 10);
    const record: SavedDesk = {
      angleDeg,
      deskHeightCm,
      deviceName,
      deviceKind,
      deviceInches,
      deviceWeightKg,
      deviceTopHeightCm,
      savedAt: today,
      savedWeek: snapshot.latestWeek,
      pickedSlug: selectedEval?.product.slug,
    };
    const nextEntry: PostureHistoryEntry = {
      angleDeg,
      loadKg,
      deskHeightCm,
      deviceName,
      savedAt: today,
      savedWeek: snapshot.latestWeek,
      pickedName: selectedEval?.product.name,
    };
    const nextHistory = [nextEntry, ...history].slice(0, 10);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextHistory));
      setSavedDesk(record);
      setHistory(nextHistory);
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
      `AI 추천 모니터×모니터암 ${matrix.totalPairs}조합 중 ${matrix.riskPairs}개(${matrix.riskPct}%) 장착 불가·처짐 위험`,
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
    setCopiedText("진단 카드 PNG 저장 완료");
    window.setTimeout(() => setCopiedText(""), 2200);
  };

  const shareSummaryText = [
    `[고개 들어] 내 목 각도 처방`,
    `현재 ${angleDeg}° / 경추 하중 ${loadKg}kg (2L 생수 ${lift.waterBottles2L}병 · 책상 ${deskHeightCm}cm · ${device.label})`,
    `눈높이까지 +${lift.neededLiftCm}cm 필요 (전공책 약 ${lift.booksToStack}권)`,
    selectedEval
      ? selectedEval.product.category === "chair"
        ? `참고 의자: ${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)})`
        : `1순위 처방: ${selectedEval.product.name} (${formatKrw(selectedEval.product.priceKrw)}) → ${selectedEval.sim.afterAngleDeg}° (-${selectedEval.sim.savedKg}kg)`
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

  const scrollToSection = (id: string) => {
    if (typeof window !== "undefined") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const riserQuestion = snapshot.questions.find((q) => q.slug === "desk-accessories-offer-value-money-ko");
  const riserHasNoWeeklyAnswers = (riserQuestion?.stats.totalAnswers ?? 0) === 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
      {/* LEFT COLUMN (Desktop sticky): Interactive 2L Bottle Physics Canvas + Camera + Compact Desk Bar */}
      <section
        id="angle-section"
        aria-labelledby="measure-heading"
        className="min-w-0 lg:col-span-5 lg:sticky lg:top-5 rounded-3xl bg-white p-4 sm:p-5 shadow-[0_1px_4px_rgba(25,31,40,0.06)] border border-[#e5e8eb]/80 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="measure-heading" className="text-[11px] sm:text-xs font-semibold text-[#8b95a1] tabular-nums">
              {device.shortLabel} · 책상 {deskHeightCm}cm · 경추 하중
            </h2>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className={`text-[40px] sm:text-[46px] leading-none font-extrabold tracking-tight tabular-nums ${angleColor}`}>
                {angleDeg}°
              </span>
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-[#191f28] tabular-nums">
                {loadKg}kg
              </span>
              <span className="text-xs font-semibold text-[#4e5968] tabular-nums">
                (2L × {lift.waterBottles2L}병)
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${severityPill}`}>
              {severity.label}
            </span>
            <span className="text-[11px] font-semibold text-[#03a66d] tabular-nums">
              눈높이 +{lift.neededLiftCm}cm
            </span>
          </div>
        </div>

        <NeckBottleCanvas
          angleDeg={angleDeg}
          afterAngleDeg={selectedEval?.product.category === "chair" ? undefined : selectedEval?.sim.afterAngleDeg}
          previewApplied={previewApplied}
          productName={selectedEval?.product.category === "chair" ? undefined : selectedEval?.product.name}
          savedKg={selectedEval?.product.category === "chair" ? 0 : selectedEval?.sim.savedKg}
          onDragAngle={(deg) => {
            setPreviewApplied(false);
            setAngleDeg(deg);
            setAngleManuallySet(true);
          }}
        />

        {selectedEval && selectedEval.product.category !== "chair" && selectedEval.sim.savedKg > 0 && (
          <div className="rounded-2xl bg-[#f4f5f7] p-1.5 grid grid-cols-2 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setPreviewApplied(false)}
              className={`min-h-[42px] rounded-xl font-semibold transition-all cursor-pointer tabular-nums ${
                !previewApplied
                  ? "bg-white text-[#191f28] shadow-[0_1px_2px_rgba(25,31,40,0.08)]"
                  : "text-[#4e5968]"
              }`}
            >
              지금 내 목 ({angleDeg}° · {lift.waterBottles2L}병)
            </button>
            <button
              type="button"
              onClick={() => setPreviewApplied(true)}
              className={`min-h-[42px] rounded-xl font-semibold transition-all cursor-pointer tabular-nums ${
                previewApplied
                  ? "bg-[#03a66d] text-white shadow-[0_1px_2px_rgba(25,31,40,0.12)]"
                  : "text-[#03a66d] bg-[#e8f7f1]"
              }`}
            >
              {selectedEval.product.name.split(" ")[0]} 적용 (-{Math.max(1, Math.round(selectedEval.sim.savedKg / 2))}병)
            </button>
          </div>
        )}

        {/* Zero-cost immediate physical remedy */}
        {lift.neededLiftCm > 0 && (
          <div className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb]/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-[#4e5968] leading-snug">
              <strong className="text-[#191f28]">0원 임시 처방:</strong> 지금 당장 전공책{" "}
              <strong className="text-[#03a66d] tabular-nums">{lift.booksToStack}권</strong> 쌓아{" "}
              <strong className="tabular-nums">+{lift.neededLiftCm}cm</strong> 올리기
            </span>
            <span className="shrink-0 text-[11px] font-semibold text-[#8b95a1] tabular-nums">
              일 8h 기준
            </span>
          </div>
        )}

        <CameraNeckMeter
          angleDeg={angleDeg}
          onAngleChange={(deg) => {
            setPreviewApplied(false);
            setAngleDeg(deg);
            setAngleManuallySet(true);
          }}
          demoMode={demoMode}
        />

        <DeskSetupBar
          deviceKind={deviceKind}
          deviceInches={deviceInches}
          deviceWeightKg={deviceWeightKg}
          deviceTopHeightCm={deviceTopHeightCm}
          deskHeightCm={deskHeightCm}
          shortLabel={device.shortLabel}
          setupOpen={setupOpen}
          onToggleSetup={() => setSetupOpen((v) => !v)}
          customSpecOpen={customSpecOpen}
          onToggleCustomSpec={() => setCustomSpecOpen((v) => !v)}
          inchesInput={inchesInput}
          weightInput={weightInput}
          topHeightInput={topHeightInput}
          onInchesInputChange={(val) => {
            setInchesInput(val);
            const num = Number(val);
            if (Number.isFinite(num) && num >= 10 && num <= 49) {
              applyKindAndInches(deviceKind, num, false);
            }
          }}
          onInchesBlur={() => {
            const num = Number(inchesInput);
            const fallback = Number.isFinite(num) && num >= 10 && num <= 49 ? num : deviceInches;
            applyKindAndInches(deviceKind, fallback, true);
          }}
          onApplyKindAndInches={(kind, inch) => applyKindAndInches(kind, inch)}
          onDeskHeightChange={(v) => {
            setDeskHeightCm(v);
            applyEstimatedAngle(device, v);
          }}
          onWeightInputChange={(val) => {
            setWeightInput(val);
            const num = Number(val);
            if (Number.isFinite(num) && num >= 0.5 && num <= 25) setDeviceWeightKg(num);
          }}
          onWeightBlur={() => {
            const num = Number(weightInput);
            const clamped = Number.isFinite(num) ? Math.max(0.5, Math.min(25, num)) : deviceWeightKg;
            setDeviceWeightKg(clamped);
            setWeightInput(String(clamped));
          }}
          onTopHeightInputChange={(val) => {
            setTopHeightInput(val);
            const num = Number(val);
            if (Number.isFinite(num) && num >= 15 && num <= 75) {
              setDeviceTopHeightCm(num);
              applyEstimatedAngle({ ...device, defaultTopHeightCm: Math.round(num) }, deskHeightCm);
            }
          }}
          onTopHeightBlur={() => {
            const num = Number(topHeightInput);
            const clamped = Number.isFinite(num) ? Math.max(15, Math.min(75, num)) : deviceTopHeightCm;
            setDeviceTopHeightCm(clamped);
            setTopHeightInput(String(clamped));
            applyEstimatedAngle({ ...device, defaultTopHeightCm: Math.round(clamped) }, deskHeightCm);
          }}
        />
      </section>

      {/* RIGHT COLUMN: Single Focused Prescription + Compact Comparison Switcher + History */}
      <section id="recommend-section" aria-labelledby="recommend-heading" className="min-w-0 lg:col-span-7 space-y-3.5">
        {/* Live API status banner */}
        {apiStatus !== "idle" && (
          <div
            role={apiStatus === "error" ? "alert" : "status"}
            className={`rounded-2xl px-4 py-3 text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
              apiStatus === "error"
                ? "bg-[#fff0f1] text-[#c81e2b]"
                : apiStatus === "slow"
                  ? "bg-[#fef7e6] text-[#92400e]"
                  : apiStatus === "ok"
                    ? "bg-[#e8f7f1] text-[#03a66d]"
                    : "bg-white border border-[#e5e8eb] text-[#4e5968]"
            }`}
          >
            <span>{apiMessage}</span>
            {(apiStatus === "error" || apiStatus === "empty") && (
              <button
                type="button"
                onClick={() => {
                  setFilterMode("all");
                  setLiveProducts(products);
                  void checkLatestSnapshot();
                }}
                className="shrink-0 font-bold underline underline-offset-4 cursor-pointer"
              >
                다시 시도
              </button>
            )}
          </div>
        )}

        {/* Streamlined Category Switcher + Compact Controls */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 id="recommend-heading" className="text-base sm:text-lg font-extrabold tracking-tight text-[#191f28]">
              내 목 {angleDeg}° 맞춤 처방
            </h2>
            <button
              type="button"
              onClick={() => void checkLatestSnapshot()}
              disabled={apiStatus === "loading"}
              className="shrink-0 min-h-[34px] px-2.5 rounded-xl bg-white border border-[#e5e8eb] text-[11px] font-semibold text-[#4e5968] hover:text-[#191f28] cursor-pointer disabled:opacity-50"
            >
              {apiStatus === "loading" ? "최신 주 확인 중…" : `${formatWeekKo(snapshot.latestWeek)} 갱신 ↻`}
            </button>
          </div>

          <div className="rounded-2xl bg-[#e5e8eb]/70 p-1 grid grid-cols-4 gap-1" role="tablist" aria-label="처방 방식 선택">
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
                    if (tab.id === "chair") setPreviewApplied(false);
                  }}
                  className={`min-h-[42px] rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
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
        </div>

        {/* Contextual notes only when relevant */}
        {activeCategory === "monitor-riser" && riserHasNoWeeklyAnswers && (
          <div role="status" className="rounded-2xl bg-white border border-[#e5e8eb] px-4 py-2.5 text-xs text-[#4e5968] flex flex-wrap items-center justify-between gap-2">
            <span>
              이번 주({formatWeekKo(snapshot.latestWeek)}) 데스크 정리용품 질문 응답이 아직 집계 대기 중(0편)입니다. 제원 검산 처방을 먼저 보여 드립니다.
            </span>
            <Link href="/q/desk-accessories-offer-value-money-ko" className="shrink-0 font-bold text-[#191f28] underline underline-offset-4">
              질문 상태 보기 →
            </Link>
          </div>
        )}

        {device.kind === "laptop" && activeCategory === "monitor-arm" && (
          <div className="rounded-2xl bg-[#fef7e6] text-[#92400e] px-4 py-2.5 text-xs leading-relaxed">
            노트북은 VESA 홀이 없어 모니터암 거치 시 <strong>노트북 트레이(+1kg)</strong>가 필요합니다. 바로 쓰려면 <strong>[독서대]</strong>나 <strong>[받침대]</strong> 탭을 선택하세요.
          </div>
        )}

        {activeCategory === "chair" && (
          <div className="rounded-2xl bg-[#fef7e6] px-4 py-2.5 text-xs text-[#92400e] leading-relaxed">
            의자는 화면 높이를 <strong>+0cm</strong> 올려 경추 하중 감소가 0kg입니다.{" "}
            <a
              href={matrix.chairParadox.chairEntityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline underline-offset-2"
            >
              {matrix.chairParadox.chairName}({matrix.chairParadox.chairMentions}회) ↗
            </a>
            보다 먼저 모니터암·받침대로 목 각도를 맞추세요.
          </div>
        )}

        {/* Primary Single Prescription Card OR Explicit Empty State */}
        {categoryProducts.length === 0 || !selectedEval ? (
          <div role="status" className="rounded-3xl bg-white border border-[#e5e8eb] p-7 text-center space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#191f28]">조건에 맞는 처방 제품이 없습니다.</p>
              <p className="text-xs text-[#8b95a1]">필터를 초기화하거나 다른 제품군을 선택해 전체 처방을 확인하세요.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilterMode("all");
                setLiveProducts(products);
                setApiStatus("idle");
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#191f28] text-white text-xs font-semibold hover:bg-[#333d4b] cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <PrescriptionCard
              item={selectedEval}
              rankIndex={0}
              isSelected={true}
              angleDeg={angleDeg}
              deskHeightCm={deskHeightCm}
              latestWeekFallback={snapshot.latestWeek}
              onSelect={() => {
                setPreviewApplied(selectedEval.product.category !== "chair");
              }}
              onCopySearch={copyToClipboard}
            />

            {/* Compact 1-row comparison switcher (click any row to drop bottles on the left canvas) */}
            <div className="rounded-2xl sm:rounded-3xl bg-white border border-[#e5e8eb] p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#191f28]">
                  다른 제품으로 바꿔 끼워 보기 ({categoryProducts.length}종)
                </span>
                <div className="flex items-center gap-1">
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
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        filterMode === f.id
                          ? "bg-[#191f28] text-white"
                          : "bg-[#f4f5f7] text-[#4e5968] hover:text-[#191f28]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {alternativeProducts.length > 0 && (
                <div className="divide-y divide-[#f2f4f6]">
                  {alternativeProducts.map((alt) => {
                    const bottles = Math.max(1, Math.round(alt.sim.savedKg / 2));
                    const hasRisk = alt.sizeExceeded || alt.durability.status === "overload";
                    return (
                      <button
                        key={alt.product.slug}
                        type="button"
                        onClick={() => {
                          setSelectedSlug(alt.product.slug);
                          setPreviewApplied(alt.product.category !== "chair");
                        }}
                        className="w-full min-h-[48px] py-2.5 px-2 -mx-2 rounded-xl hover:bg-[#f8f9fb] transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-[13px] font-bold text-[#191f28] truncate">
                            {alt.product.name}
                          </div>
                          <div className="text-[11px] text-[#8b95a1] tabular-nums truncate">
                            {formatKrw(alt.product.priceKrw)} · 보증 {alt.product.warrantyYears}년
                            {alt.product.genrankMentions4w > 0 ? ` · AI ${alt.product.genrankMentions4w}회` : ""}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          {hasRisk ? (
                            <span className="inline-block rounded-lg bg-[#fff0f1] text-[#f04452] px-2 py-1 text-[11px] font-bold">
                              {alt.sizeExceeded ? `최대 ${alt.product.supportedInches?.[1]}" 초과` : "하중 초과"}
                            </span>
                          ) : alt.product.category === "chair" ? (
                            <span className="inline-block rounded-lg bg-[#f2f4f6] text-[#4e5968] px-2 py-1 text-[11px] font-semibold">
                              화면 +0cm
                            </span>
                          ) : (
                            <span className="inline-block rounded-lg bg-[#e8f7f1] text-[#03a66d] px-2 py-1 text-[11px] font-bold tabular-nums">
                              -{bottles}병 ({alt.sim.afterAngleDeg}°)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Posture history & sharing bar */}
        <PostureHistoryBar
          angleDeg={angleDeg}
          loadKg={loadKg}
          latestWeek={snapshot.latestWeek}
          savedDesk={savedDesk}
          history={history}
          justSaved={justSaved}
          copiedText={copiedText}
          onRestoreSaved={() => {
            if (!savedDesk) return;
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
            scrollToSection("recommend-section");
          }}
          onSaveDesk={handleSaveDesk}
          onDownloadPng={downloadResultCardPng}
          onCopySummary={() => copyToClipboard(shareSummaryText, "처방 결과 복사 완료")}
          onDownloadIcs={downloadWeeklyReminderIcs}
        />
      </section>

      {/* Mobile-only sticky summary bar when scrolling down */}
      {showStickyBar && selectedEval && (
        <div className="lg:hidden fixed inset-x-0 bottom-3 z-40 px-3 pointer-events-none">
          <div className="max-w-[560px] mx-auto pointer-events-auto rounded-2xl bg-[#191f28]/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(25,31,40,0.28)] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => scrollToSection("angle-section")}
              className="text-left min-w-0 cursor-pointer"
            >
              <div className="text-[11px] text-[#b0b8c1] tabular-nums truncate">
                내 목 {angleDeg}° ({loadKg}kg · 2L×{lift.waterBottles2L}병)
              </div>
              <div className="text-xs font-bold text-white truncate">
                {selectedEval.product.name}
                {selectedEval.product.category !== "chair" && selectedEval.sim.savedKg > 0 && (
                  <span className="text-[#34d399] ml-1 tabular-nums">
                    -{Math.max(1, Math.round(selectedEval.sim.savedKg / 2))}병
                  </span>
                )}
              </div>
            </button>
            <a
              href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(selectedEval.product.searchQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 min-h-[38px] px-3.5 rounded-xl bg-[#03a66d] text-white text-xs font-bold inline-flex items-center hover:bg-[#028c5c]"
            >
              네이버 쇼핑 ↗
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
