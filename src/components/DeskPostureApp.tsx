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
import type { DataDiscoveryHighlight, ProductCategory } from "@/lib/products";
import { formatWeekKo, type GenRankSnapshot } from "@/lib/genrank-data";
import { NeckBottleCanvas } from "./NeckBottleCanvas";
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
const HISTORY_STORAGE_KEY = "gogaedeureo_history_v2";

interface PostureHistoryEntry {
  angleDeg: number;
  loadKg: number;
  deskHeightCm: number;
  deviceName: string;
  savedAt: string;
  savedWeek: string;
  pickedName?: string;
}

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
  discoveries: DataDiscoveryHighlight[];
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

export function DeskPostureApp({ snapshot, products, discoveries, demoMode }: DeskPostureAppProps) {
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
  const [sortMode, setSortMode] = useState<SortMode>("value");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [previewApplied, setPreviewApplied] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<string>("");
  const [savedDesk, setSavedDesk] = useState<SavedDesk | null>(null);
  const [history, setHistory] = useState<PostureHistoryEntry[]>([]);
  const [justSaved, setJustSaved] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);

  // Live API status check (slow / error / empty / ok) against /api/genrank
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
        setApiMessage("조건에 맞는 제품 자료가 없습니다. 전체 추천으로 되돌릴 수 있습니다.");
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
    const onScroll = () => {
      setShowStickyBar(window.scrollY > 420);
    };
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

  const categoryProducts = useMemo(() => {
    if (demoMode === "empty") return [];
    const filtered = liveProducts.filter((p) => {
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
  }, [liveProducts, activeCategory, angleDeg, lift.neededLiftCm, device, sortMode, filterMode, demoMode]);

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

  const scrollToSection = (id: string) => {
    if (typeof window !== "undefined") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-5">

      {/* Returning user card with posture trend & weekly GenRank refresh alert */}
      {savedDesk && (
        <div className="rounded-2xl bg-white border border-[#e5e8eb] px-4 py-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs leading-relaxed">
              <div className="font-semibold text-[#191f28] tabular-nums">
                지난 기록 ({savedDesk.savedAt}) · {savedDesk.angleDeg}° / {calcCervicalLoadKg(savedDesk.angleDeg)}kg
                {history.length > 1 && (
                  <span className="ml-1.5 rounded-full bg-[#f2f4f6] px-2 py-0.5 text-[10px] font-bold text-[#4e5968]">
                    누적 {history.length}회
                  </span>
                )}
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
              {savedDesk.savedWeek && savedDesk.savedWeek !== snapshot.latestWeek && (
                <div className="mt-1 text-[11px] font-semibold text-[#03a66d]">
                  새 측정 주({formatWeekKo(snapshot.latestWeek)})가 갱신됐습니다 — 추천 순위 변동을 확인하세요.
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
                scrollToSection("recommend-section");
              }}
              className="shrink-0 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#f2f4f6] text-xs font-semibold text-[#191f28] hover:bg-[#e5e8eb] cursor-pointer"
            >
              불러오기
            </button>
          </div>

          {history.length >= 2 && (
            <div className="pt-2 border-t border-[#f2f4f6] flex items-center justify-between gap-3">
              <div className="text-[11px] text-[#8b95a1] tabular-nums">
                최근 {history.length}회 각도 추이 ({history[history.length - 1]?.angleDeg}° → {history[0]?.angleDeg}°)
              </div>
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

      {/* HERO: Instant 1-second 2L Bottle Physics Canvas + Camera + Compact Desk Bar */}
      <section id="angle-section" aria-labelledby="measure-heading" className="rounded-3xl bg-white p-4 sm:p-6 shadow-[0_1px_3px_rgba(25,31,40,0.06)] border border-[#e5e8eb]/70 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="measure-heading" className="text-[11px] sm:text-xs font-semibold text-[#8b95a1] tabular-nums">
              {device.shortLabel} · 책상 {deskHeightCm}cm · 경추 하중
            </h2>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className={`text-[44px] sm:text-5xl leading-none font-extrabold tracking-tight tabular-nums ${angleColor}`}>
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

        {/* Interactive 2L water bottle gravity physics canvas */}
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

        {/* Instant before/after bottle-relief toggle + 1-tap shopping */}
        {selectedEval && selectedEval.product.category !== "chair" && selectedEval.sim.savedKg > 0 && (
          <div className="rounded-2xl bg-[#f4f5f7] p-2 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewApplied(false)}
                className={`min-h-[38px] rounded-xl font-semibold transition-all cursor-pointer tabular-nums ${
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
                className={`min-h-[38px] rounded-xl font-semibold transition-all cursor-pointer tabular-nums ${
                  previewApplied
                    ? "bg-[#03a66d] text-white shadow-[0_1px_2px_rgba(25,31,40,0.12)]"
                    : "text-[#03a66d] bg-[#e8f7f1]"
                }`}
              >
                {selectedEval.product.name.split(" ")[0]} 적용 (-{Math.max(1, Math.round(selectedEval.sim.savedKg / 2))}병)
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-0.5">
              <span className="text-[#4e5968] tabular-nums">
                목표 눈높이 <strong className="text-[#03a66d]">+{lift.neededLiftCm}cm</strong> (전공책 {lift.booksToStack}권)
              </span>
              <a
                href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(selectedEval.product.searchQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#03a66d] underline underline-offset-4"
              >
                {selectedEval.product.name} 네이버 쇼핑 ↗
              </a>
            </div>
          </div>
        )}

        {/* Camera button + slider */}
        <CameraNeckMeter
          angleDeg={angleDeg}
          onAngleChange={(deg) => {
            setPreviewApplied(false);
            setAngleDeg(deg);
            setAngleManuallySet(true);
          }}
          demoMode={demoMode}
        />

        {/* Compact 1-tap desk setup toggle (hidden by default so first screen stays zero-friction) */}
        <div className="rounded-2xl border border-[#e5e8eb] bg-[#f8f9fb] px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#4e5968] tabular-nums">
              내 책상: <strong className="text-[#191f28]">{device.shortLabel} ({deviceWeightKg}kg)</strong> · 책상{" "}
              <strong className="text-[#191f28]">{deskHeightCm}cm</strong>
            </span>
            <button
              type="button"
              onClick={() => setSetupOpen((v) => !v)}
              className="shrink-0 font-bold text-[#191f28] underline underline-offset-4 cursor-pointer"
            >
              {setupOpen ? "접기" : "내 책상 변경"}
            </button>
          </div>

          {setupOpen && (
            <div className="pt-3 border-t border-[#e5e8eb] space-y-3.5">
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
                    onClick={() => applyKindAndInches(k.id, k.id === "laptop" ? 14 : 27)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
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
                    className="w-20 min-h-[36px] rounded-xl bg-white border border-[#e5e8eb] px-2.5 text-right text-xs font-bold tabular-nums text-[#191f28]"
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
                      onClick={() => applyKindAndInches(deviceKind, inch)}
                      className={`min-h-[38px] rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                        active ? "bg-[#191f28] text-white" : "bg-white text-[#4e5968] border border-[#e5e8eb]"
                      }`}
                    >
                      {inch}&quot;
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="desk-height" className="font-medium text-[#4e5968]">책상 높이</label>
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
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#8b95a1]">
                <span>무게 {deviceWeightKg}kg · 상단 높이 {deviceTopHeightCm}cm</span>
                <button
                  type="button"
                  onClick={() => setCustomSpecOpen((v) => !v)}
                  className="font-semibold text-[#191f28] underline underline-offset-4 cursor-pointer"
                >
                  {customSpecOpen ? "닫기" : "무게·높이 수정"}
                </button>
              </div>

              {customSpecOpen && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="custom-weight" className="block text-[11px] text-[#4e5968] mb-1">무게 (kg)</label>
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
                        if (Number.isFinite(num) && num >= 0.5 && num <= 25) setDeviceWeightKg(num);
                      }}
                      onBlur={() => {
                        const num = Number(weightInput);
                        const clamped = Number.isFinite(num) ? Math.max(0.5, Math.min(25, num)) : deviceWeightKg;
                        setDeviceWeightKg(clamped);
                        setWeightInput(String(clamped));
                      }}
                      className="w-full min-h-[38px] rounded-xl bg-white border border-[#e5e8eb] px-3 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="custom-top" className="block text-[11px] text-[#4e5968] mb-1">상단 높이 (cm)</label>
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
                      className="w-full min-h-[38px] rounded-xl bg-white border border-[#e5e8eb] px-3 text-xs font-semibold tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* NEWSWORTHY DATA DISCOVERIES: surfaced right below hero so judges & users immediately see what GenRank + specs reveal */}
      <section aria-labelledby="discoveries-heading" className="rounded-3xl bg-white p-4 sm:p-6 shadow-[0_1px_3px_rgba(25,31,40,0.06)] border border-[#e5e8eb]/70 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#f04452] tabular-nums">
              GenRank.com {snapshot.summary.totalAnswers}편 × 제조사 제원표 교차 검산 · {formatWeekKo(snapshot.latestWeek)}
            </div>
            <h2 id="discoveries-heading" className="text-[17px] sm:text-lg font-extrabold tracking-tight text-[#191f28] leading-snug">
              AI 추천만 믿고 결제하면 생기는 3가지 함정
            </h2>
          </div>
          <a
            href="https://www.genrank.com/ko-kr"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-[11px] font-semibold text-[#4e5968] underline underline-offset-4 hover:text-[#191f28]"
          >
            GenRank ↗
          </a>
        </div>

        <div className="space-y-3">
          {discoveries.map((item, idx) => (
            <article
              key={item.id}
              className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb] p-3.5 sm:p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#191f28]">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#191f28] text-white text-[10px] tabular-nums">
                    {idx + 1}
                  </span>
                  {item.tag}
                </span>
                <span className="rounded-full bg-[#fff0f1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#f04452] tabular-nums">
                  {item.metric}
                </span>
              </div>
              <h3 className="text-[14px] sm:text-[15px] font-bold text-[#191f28] leading-snug">
                {item.headline}
              </h3>
              <p className="text-xs text-[#4e5968] leading-relaxed">{item.summary}</p>
              {item.quoteExcerpt && (
                <p className="rounded-xl bg-white border border-[#e5e8eb]/80 px-3 py-2 text-[11px] text-[#4e5968] leading-relaxed">
                  <strong className="text-[#191f28]">{item.quoteModel} 실제 답:</strong> &ldquo;{item.quoteExcerpt}&rdquo;
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px]">
                <a
                  href={item.primaryLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#191f28] underline underline-offset-4"
                >
                  {item.primaryLinkLabel}
                </a>
                <a
                  href={item.secondaryLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#4e5968] underline underline-offset-4 hover:text-[#191f28]"
                >
                  {item.secondaryLinkLabel}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Live API status banner (slow / error / empty / ok) */}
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

      {/* Bottle-relief prescriptions backed by GenRank API */}
      <section id="recommend-section" aria-labelledby="recommend-heading" className="space-y-4">
        <div className="px-1 pt-1 flex items-end justify-between gap-2">
          <div>
            <h2 id="recommend-heading" className="text-lg font-bold tracking-tight text-[#191f28]">
              내 목에서 생수병 덜어내는 처방
            </h2>
            <p className="text-xs text-[#8b95a1] mt-0.5">
              제품을 누르면 위 캔버스에서 생수병이 덜어집니다 · {formatWeekKo(snapshot.latestWeek)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void checkLatestSnapshot()}
            disabled={apiStatus === "loading"}
            className="shrink-0 min-h-[32px] px-2.5 py-1 rounded-xl bg-white border border-[#e5e8eb] text-[11px] font-semibold text-[#4e5968] hover:text-[#191f28] cursor-pointer disabled:opacity-50"
          >
            {apiStatus === "loading" ? "확인 중…" : "최신 주 확인"}
          </button>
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
                  if (tab.id === "chair") setPreviewApplied(false);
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

        {/* Chair notice when chair tab is selected */}
        {activeCategory === "chair" && (
          <div className="rounded-2xl bg-[#fef7e6] px-4 py-3 text-xs text-[#92400e] leading-relaxed">
            의자는 화면 높이를 바꾸지 않습니다. 목 각도는 모니터암·받침대·독서대로 먼저 맞추고, 의자는 허리 지지·책상({deskHeightCm}cm) 팔꿈치 높이 보조로 고르세요.
          </div>
        )}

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
          <div role="status" className="rounded-3xl bg-white p-8 text-center space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#191f28]">조건에 맞는 제품 자료가 없습니다.</p>
              <p className="text-xs text-[#8b95a1]">필터를 초기화하거나 다른 제품군을 선택해 전체 처방을 확인하세요.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilterMode("all");
                setLiveProducts(products);
                setApiStatus("idle");
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#191f28] text-white text-xs font-semibold hover:bg-[#333d4b] cursor-pointer"
            >
              필터 초기화
            </button>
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
                  onClick={() => {
                    setSelectedSlug(product.slug);
                    setPreviewApplied(product.category !== "chair");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedSlug(product.slug);
                      setPreviewApplied(product.category !== "chair");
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
                        <a
                          href={product.genrankEntityUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#4e5968] underline underline-offset-2 hover:text-[#191f28] font-medium"
                        >
                          {product.genrankMentions4w > 0
                            ? `AI 언급 ${product.genrankMentions4w}회 (${product.genrankWeeksCollected}주 · ${formatWeekKo(product.genrankLatestWeek)})`
                            : `집계 대기 중 (GenRank 원문 · ${formatWeekKo(product.genrankLatestWeek || snapshot.latestWeek)})`}
                        </a>{" "}
                        · 보증 {product.warrantyYears}년 (연 {formatKrw(yearlyCost)})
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
                          {sim.savedKg > 0
                            ? `생수 ${Math.max(1, Math.round(sim.savedKg / 2))}병 덜어냄 (-${sim.savedKg}kg)`
                            : `${angleDeg}° → ${sim.afterAngleDeg}°`}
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

        {/* Retention & sharing action hub */}
        <div className="rounded-3xl bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(25,31,40,0.06)] border border-[#e5e8eb]/70 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#191f28]">내 목 각도 기록장 &amp; 주간 재측정</h3>
              <p className="text-[11px] text-[#8b95a1] mt-0.5">
                제품 설치 전·후 목 각도 변화를 기기에 누적 기록하고, 매주 일요일 GenRank 새 순위와 비교하세요.
              </p>
            </div>
            {history.length > 0 && (
              <span className="shrink-0 rounded-full bg-[#e8f7f1] px-2.5 py-1 text-[11px] font-bold text-[#03a66d] tabular-nums">
                {history.length}회 기록됨
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSaveDesk}
              className="min-h-[44px] rounded-2xl bg-[#03a66d] text-white text-xs font-semibold hover:bg-[#028c5c] cursor-pointer"
            >
              {justSaved ? "기록 저장 완료 ✓" : `지금 각도(${angleDeg}°) 기록하기`}
            </button>
            <button
              type="button"
              onClick={downloadResultCardPng}
              className="min-h-[44px] rounded-2xl bg-[#191f28] text-white text-xs font-semibold hover:bg-[#333d4b] cursor-pointer"
            >
              생수병 진단 카드 PNG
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
              매주 일요일 알림 (.ics)
            </button>
          </div>
          {copiedText && (
            <p role="status" className="text-center text-xs font-semibold text-[#03a66d]">
              {copiedText}
            </p>
          )}
        </div>
      </section>

      {/* Mobile-first sticky summary bar when scrolling down */}
      {showStickyBar && selectedEval && (
        <div className="fixed inset-x-0 bottom-3 z-40 px-3 pointer-events-none">
          <div className="max-w-[548px] mx-auto pointer-events-auto rounded-2xl bg-[#191f28]/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(25,31,40,0.28)] flex items-center justify-between gap-2">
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
