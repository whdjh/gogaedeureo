#!/usr/bin/env node
/**
 * GenRank.com API v2 weekly data collector for 고개 들어 (gogaedeureo)
 *
 * Fetches completed weekly runs and raw AI responses for 6 desk/posture questions,
 * computes exact blind-spot statistics (missing eye-level, neck angle, desk height,
 * load margin, warranty mentions), and stores a static JSON snapshot in data/genrank.json.
 *
 * Usage:
 *   GENRANK_API_KEY=grk_... node scripts/fetch-genrank.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "genrank.json");

const BASE_URL = "https://www.genrank.com/api/v2";

const TARGET_QUESTIONS = [
  {
    slug: "office-desk-best-general-3",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    categoryKey: "products-office-desk",
  },
  {
    slug: "office-desk-best-general-2",
    category: "book-stand",
    categoryLabel: "독서대",
    categoryKey: "products-office-desk",
  },
  {
    slug: "desk-accessories-offer-value-money-ko",
    category: "monitor-riser",
    categoryLabel: "모니터 받침대·정리",
    categoryKey: "products-office-desk",
  },
  {
    slug: "electronics-tvs-best-general-3",
    category: "monitor",
    categoryLabel: "사무용 모니터",
    categoryKey: "products-electronics-tvs",
  },
  {
    slug: "electronics-tvs-best-general",
    category: "monitor-pro",
    categoryLabel: "작업용 모니터",
    categoryKey: "products-electronics-tvs",
  },
  {
    slug: "home-furniture-best-office-chair",
    category: "chair",
    categoryLabel: "사무용 의자",
    categoryKey: "products-home-furniture",
  },
  {
    slug: "electronics-computers-best-general",
    category: "laptop",
    categoryLabel: "노트북",
    categoryKey: "products-electronics-computers",
  },
];

function loadApiKey() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY.trim();
  const candidates = [
    path.join(ROOT, ".env.local"),
    path.join(ROOT, ".env"),
    path.resolve(ROOT, "..", ".env.genrank"),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, "utf-8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("GENRANK_API_KEY=")) {
        return trimmed.slice("GENRANK_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  return "";
}

const API_KEY = loadApiKey();
if (!API_KEY) {
  console.error("ERROR: GENRANK_API_KEY is required.");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function apiGet(route) {
  const res = await fetch(`${BASE_URL}${route}`, {
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} on ${route}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

function analyzeText(text) {
  const t = text || "";
  return {
    mentionsEyeLevel: /눈높이|시선\s*높이|거북목|목\s*통증|목\s*건강|경추/.test(t),
    mentionsAngleDeg: /\d+\s*도|각도\s*조절|기울기/.test(t),
    mentionsExactAngleNum: /\d+\s*도/.test(t),
    mentionsDeskHeight: /책상\s*높이|좌판\s*높이|앉은키|책상\s*위\s*\d+/.test(t),
    mentionsHeightCm: /\d+\s*(cm|mm)|높이\s*조절|엘리베이션|피벗|틸트/.test(t),
    mentionsLoadMargin: /여유\s*하중|최대\s*하중의|70%|75%|80%|처짐|장력\s*조절/.test(t),
    mentionsWarranty: /보증|워런티|AS|\d+년\s*무상/.test(t),
  };
}

function extractExcerpt(text, maxLen = 110) {
  const clean = (text || "").replace(/\s+/g, " ").replace(/[#*>`]/g, "").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen).trim() + "…";
}

async function main() {
  console.log("1. Checking completed Korean national runs...");
  const runsRes = await apiGet("/runs?language=ko&scope=national&weeks=12");
  const completedWeeks = (runsRes.runs || [])
    .filter((r) => r.status === "completed" && r.week_start)
    .map((r) => r.week_start)
    .sort()
    .reverse();

  const latestWeek = completedWeeks[0];
  const targetWeeks = completedWeeks.slice(0, 9); // Up to 9 most recent completed weeks (~54 calls, ~2 min)
  console.log(`Latest completed week: ${latestWeek}. Collecting ${targetWeeks.length} weeks:`, targetWeeks);

  // Check if existing file already has this latestWeek (skip unless --force)
  if (!process.argv.includes("--force") && fs.existsSync(DATA_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(DATA_PATH, "utf-8"));
      if (existing.latestWeek === latestWeek && existing.weeks?.length >= targetWeeks.length) {
        console.log(`Already up to date for week ${latestWeek}. Use --force to re-fetch.`);
        return;
      }
    } catch {}
  }

  const questionsOut = [];
  let totalAnswersAll = 0;
  let totalEyeLevelAll = 0;
  let totalExactAngleAll = 0;
  let totalDeskHeightAll = 0;
  let totalLoadMarginAll = 0;
  let totalWarrantyAll = 0;

  for (const qMeta of TARGET_QUESTIONS) {
    console.log(`\nFetching ${qMeta.slug} (${qMeta.categoryLabel})...`);
    let latestData = null;
    const weeklyStats = [];
    const entityMap = new Map();
    const latestResponses = [];

    let qTotal = 0;
    let qEyeLevel = 0;
    let qExactAngle = 0;
    let qDeskHeight = 0;
    let qHeightCm = 0;
    let qLoadMargin = 0;
    let qWarranty = 0;

    for (let i = 0; i < targetWeeks.length; i++) {
      const wk = targetWeeks[i];
      await sleep(2200); // stay safely under 30 req/min
      let res;
      try {
        res = await apiGet(`/questions/${qMeta.slug}/results?language=ko&week=${wk}`);
      } catch (err) {
        console.warn(`  Skip ${qMeta.slug} @ ${wk}: ${err.message}`);
        continue;
      }
      const okCheck = (res.responses || []).filter((r) => r.status === "ok" && r.response_text);
      if (okCheck.length === 0 && i === 0) {
        // Fallback: question may not be in the latest weekly panel; fetch its latest available week once
        try {
          res = await apiGet(`/questions/${qMeta.slug}/results?language=ko`);
        } catch {}
      }
      if (i === 0) latestData = res;

      const modelNames = new Map((res.models || []).map((m) => [m.model_id, m.name]));
      const responses = (res.responses || []).filter((r) => r.status === "ok" && r.response_text);

      let wEye = 0;
      let wAngle = 0;
      let wDesk = 0;

      for (const r of responses) {
        const flags = analyzeText(r.response_text);
        qTotal++;
        totalAnswersAll++;
        if (flags.mentionsEyeLevel) { qEyeLevel++; totalEyeLevelAll++; wEye++; }
        if (flags.mentionsExactAngleNum) { qExactAngle++; totalExactAngleAll++; wAngle++; }
        if (flags.mentionsDeskHeight) { qDeskHeight++; totalDeskHeightAll++; wDesk++; }
        if (flags.mentionsHeightCm) qHeightCm++;
        if (flags.mentionsLoadMargin) { qLoadMargin++; totalLoadMarginAll++; }
        if (flags.mentionsWarranty) { qWarranty++; totalWarrantyAll++; }

        for (const ent of r.entities || []) {
          const key = ent.id || ent.slug || ent.name;
          if (!entityMap.has(key)) {
            entityMap.set(key, {
              id: ent.id,
              slug: ent.slug,
              name: ent.name,
              mentions: 0,
              latestMentions: 0,
              bestRank: ent.rank || 99,
              modelsLatest: [],
            });
          }
          const rec = entityMap.get(key);
          rec.mentions++;
          if (ent.rank && ent.rank < rec.bestRank) rec.bestRank = ent.rank;
          if (i === 0) {
            rec.latestMentions++;
            const mName = modelNames.get(r.model_id) || r.model_id;
            if (!rec.modelsLatest.includes(mName)) rec.modelsLatest.push(mName);
          }
        }

        if (i === 0) {
          latestResponses.push({
            modelId: r.model_id,
            modelName: modelNames.get(r.model_id) || r.model_id,
            measuredAt: r.measured_at,
            weekStart: r.week_start,
            excerpt: extractExcerpt(r.response_text, 120),
            entityCount: (r.entities || []).length,
            topEntities: (r.entities || []).slice(0, 4).map((e) => e.name),
            flags,
          });
        }
      }

      weeklyStats.push({
        weekStart: wk,
        answers: responses.length,
        eyeLevel: wEye,
        exactAngle: wAngle,
        deskHeight: wDesk,
      });
    }

    const topEntities = Array.from(entityMap.values())
      .sort((a, b) => b.mentions - a.mentions || a.bestRank - b.bestRank)
      .slice(0, 15);

    questionsOut.push({
      slug: qMeta.slug,
      text: latestData?.question?.text || qMeta.slug,
      category: qMeta.category,
      categoryLabel: qMeta.categoryLabel,
      categoryKey: qMeta.categoryKey,
      genrankQuestionUrl: `https://www.genrank.com/ko-kr/q/${qMeta.slug}`,
      genrankCategoryUrl: `https://www.genrank.com/ko-kr/c/${qMeta.categoryKey}`,
      latestWeek: latestData?.week_start || latestWeek,
      stats: {
        weeksCollected: weeklyStats.length,
        totalAnswers: qTotal,
        mentionsEyeLevel: qEyeLevel,
        mentionsExactAngleNum: qExactAngle,
        mentionsDeskHeight: qDeskHeight,
        mentionsHeightCm: qHeightCm,
        mentionsLoadMargin: qLoadMargin,
        mentionsWarranty: qWarranty,
      },
      weeklyStats,
      topEntities,
      latestResponses,
    });
  }

  const output = {
    fetchedAt: new Date().toISOString(),
    latestWeek,
    weeks: targetWeeks,
    summary: {
      questionCount: questionsOut.length,
      weeksCount: targetWeeks.length,
      totalAnswers: totalAnswersAll,
      mentionsEyeLevel: totalEyeLevelAll,
      mentionsExactAngleNum: totalExactAngleAll,
      mentionsDeskHeight: totalDeskHeightAll,
      mentionsLoadMargin: totalLoadMarginAll,
      mentionsWarranty: totalWarrantyAll,
    },
    questions: questionsOut,
  };

  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(output, null, 2), "utf-8");
  console.log("\n=== SUMMARY ===");
  console.log(JSON.stringify(output.summary, null, 2));
  console.log(`Saved to ${DATA_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
