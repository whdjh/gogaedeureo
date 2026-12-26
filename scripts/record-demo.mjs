#!/usr/bin/env node
/**
 * Automated 390x844 mobile demo video recorder for 고개 들어 (gogaedeureo)
 *
 * Usage:
 *   NODE_PATH=/path/to/playwright/node_modules node scripts/record-demo.mjs https://gogaedeureo-pi.vercel.app
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const TARGET_URL = process.argv[2] || "https://gogaedeureo-pi.vercel.app";
const OUT_DIR = path.resolve(process.cwd(), "demo-video");
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function smoothScroll(page, targetY, steps = 18, stepMs = 45) {
  const startY = await page.evaluate(() => window.scrollY);
  for (let i = 1; i <= steps; i++) {
    const y = Math.round(startY + ((targetY - startY) * i) / steps);
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await sleep(stepMs);
  }
}

async function main() {
  console.log(`Recording mobile 390x844 demo of ${TARGET_URL}...`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "ko-KR",
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 780, height: 1688 },
    },
  });

  const page = await context.newPage();
  await page.goto(TARGET_URL, { waitUntil: "networkidle" });
  await sleep(2200);

  // STEP 1: Pick 32" monitor & adjust desk height to 70cm
  await page.getByRole("button", { name: '32"' }).click();
  await sleep(900);
  await page.locator("#desk-height").fill("70");
  await page.locator("#desk-height").dispatchEvent("input");
  await page.locator("#desk-height").dispatchEvent("change");
  await sleep(1100);

  // Move to STEP 2
  await page.getByRole("button", { name: /다음: 내 목 각도 재기/ }).click();
  await sleep(1800);

  // STEP 2: Smoothly move neck angle slider from current to 32 deg (danger red!)
  const slider = page.locator("#angle-slider");
  for (const deg of [16, 22, 28, 32]) {
    await slider.fill(String(deg));
    await slider.dispatchEvent("input");
    await slider.dispatchEvent("change");
    await sleep(650);
  }
  await sleep(1600);

  // Scroll slightly to show camera guide & button
  await smoothScroll(page, 260, 12, 40);
  await sleep(1400);

  // Move to STEP 3
  await page.getByRole("button", { name: /내 책상에 맞는 제품 보기/ }).click();
  await sleep(2000);

  // Scroll down to see monitor arm cards (NB F80 overload/size warning vs PMA2X safe)
  await smoothScroll(page, 380, 14, 45);
  await sleep(1500);

  // Click '오래 쓰기순' sort
  await page.getByRole("button", { name: "오래 쓰기순" }).click();
  await sleep(1500);

  // Click 카멜마운트 PMA2X card & scroll back up to see green arm diagram
  await page.getByRole("button", { name: /카멜마운트 PMA2X/ }).first().click();
  await smoothScroll(page, 0, 14, 40);
  await sleep(1800);

  // Switch to 받침대 tab & click 이케아 ELLOVEN
  await smoothScroll(page, 300, 10, 40);
  await page.getByRole("tab", { name: "받침대" }).click();
  await sleep(1400);
  await page.getByRole("button", { name: /이케아 ELLOVEN/ }).first().click();
  await smoothScroll(page, 0, 12, 40);
  await sleep(1600);

  // Switch to 의자 tab to show honest chair guidance
  await smoothScroll(page, 300, 10, 40);
  await page.getByRole("tab", { name: "의자" }).click();
  await sleep(1200);
  await smoothScroll(page, 0, 12, 40);
  await sleep(1600);

  // Scroll down to GenRank 9-week 397-answer finding card
  await smoothScroll(page, 1250, 22, 45);
  await sleep(2200);

  // Click into question detail page (/q/office-desk-best-general-3)
  await page.getByRole("link", { name: /책상 넓게 쓰는 모니터암 추천해 줘/ }).click();
  await page.waitForLoadState("networkidle");
  await sleep(2000);
  await smoothScroll(page, 520, 16, 45);
  await sleep(2000);

  // Final pause & save video
  const video = page.video();
  await context.close();
  await browser.close();

  if (video) {
    const rawPath = await video.path();
    const finalPath = path.join(OUT_DIR, "gogaedeureo-demo.webm");
    fs.renameSync(rawPath, finalPath);
    const sizeMb = (fs.statSync(finalPath).size / (1024 * 1024)).toFixed(2);
    console.log(`Saved demo video: ${finalPath} (${sizeMb} MB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
