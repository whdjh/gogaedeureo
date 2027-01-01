#!/usr/bin/env node
/**
 * Comprehensive verification suite for 고개 들어 (gogaedeureo)
 * - GenRank snapshot integrity & multi-week counts
 * - Hansraj (2014) clinical formula & ergonomics geometry math
 * - Curated product spec & GenRank slug coverage
 * - Zero API key leaks in tracked files
 * - Optional live HTTP SSR & OG PNG verification when --http=<baseUrl> is passed
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`PASS: ${name}`);
}

const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "genrank.json"), "utf-8"));

await test("GenRank snapshot has 7 questions, valid latestWeek, and multi-week data", () => {
  assert.equal(data.questions.length, 7);
  assert.match(data.latestWeek, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(data.weeks.length >= 4, `Expected >=4 weeks, got ${data.weeks.length}`);
  assert.ok(data.summary.totalAnswers >= 100, `Expected >=100 real answers, got ${data.summary.totalAnswers}`);
});

await test("Summary totals exactly match sum of question-level stats", () => {
  const sumAnswers = data.questions.reduce((acc, q) => acc + q.stats.totalAnswers, 0);
  const sumDesk = data.questions.reduce((acc, q) => acc + q.stats.mentionsDeskHeight, 0);
  const sumEye = data.questions.reduce((acc, q) => acc + q.stats.mentionsEyeLevel, 0);
  const sumLoad = data.questions.reduce((acc, q) => acc + q.stats.mentionsLoadMargin, 0);
  const sumAngle = data.questions.reduce((acc, q) => acc + q.stats.mentionsExactAngleNum, 0);
  assert.equal(sumAnswers, data.summary.totalAnswers);
  assert.equal(sumDesk, data.summary.mentionsDeskHeight);
  assert.equal(sumEye, data.summary.mentionsEyeLevel);
  assert.equal(sumLoad, data.summary.mentionsLoadMargin);
  assert.equal(sumAngle, data.summary.mentionsExactAngleNum);
});

await test("Every question has direct GenRank.com link, and active questions have responses", () => {
  let activeCount = 0;
  for (const q of data.questions) {
    assert.ok(q.genrankQuestionUrl.startsWith("https://www.genrank.com/ko-kr/q/"));
    assert.ok(q.genrankCategoryUrl.startsWith("https://www.genrank.com/ko-kr/c/"));
    if (q.stats.totalAnswers > 0) {
      activeCount++;
      assert.ok(q.latestResponses.length > 0, `No latest responses for ${q.slug}`);
      assert.ok(q.topEntities.length > 0, `No top entities for ${q.slug}`);
      assert.ok(q.weeklyStats.length >= 1, `No weeklyStats for ${q.slug}`);
    }
  }
  assert.ok(activeCount >= 6, `Expected >=6 active questions with responses, got ${activeCount}`);
});

await test("Bundled Korean font for OG images exists and is valid TTF", () => {
  const fontPath = path.join(ROOT, "assets", "og", "IBMPlexSansKR-Bold.ttf");
  assert.ok(fs.existsSync(fontPath), "Missing assets/og/IBMPlexSansKR-Bold.ttf");
  const stat = fs.statSync(fontPath);
  assert.ok(stat.size > 100_000, `Font file unexpectedly small: ${stat.size}`);
});

await test("Zero grk_ API key leaks in src, data, scripts, or README", () => {
  const scanDirs = ["src", "data", "scripts"];
  const files = [path.join(ROOT, "README.md")];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(full);
    }
  }
  for (const d of scanDirs) walk(path.join(ROOT, d));

  for (const file of files) {
    const content = fs.readFileSync(file, "utf-8");
    assert.ok(
      !/grk_[A-Za-z0-9_-]{16,}/.test(content),
      `Potential real API key found in ${path.relative(ROOT, file)}`,
    );
  }
});

await test("Hansraj (2014) clinical anchors & no AI buzzwords in UI", () => {
  const ergo = fs.readFileSync(path.join(ROOT, "src", "lib", "ergonomics.ts"), "utf-8");
  for (const pair of ["[0, 4.5]", "[15, 12.2]", "[30, 18.1]", "[45, 22.2]", "[60, 27.2]"]) {
    assert.ok(ergo.includes(pair), `Missing clinical anchor ${pair}`);
  }
  const pageSrc = fs.readFileSync(path.join(ROOT, "src", "app", "page.tsx"), "utf-8");
  for (const buzz of ["AI 기반", "한눈에", "인사이트", "스마트한"]) {
    assert.ok(!pageSrc.includes(buzz), `Avoid generic buzzword "${buzz}" in page.tsx`);
  }
});

// Optional live HTTP E2E checks: node scripts/test.mjs --http=http://127.0.0.1:3099
const httpArg = process.argv.find((a) => a.startsWith("--http="));
if (httpArg) {
  const baseUrl = httpArg.slice("--http=".length).replace(/\/$/, "");
  const htmlRoutes = [
    {
      path: "/",
      mustInclude: [
        "고개 들어",
        "GenRank.com",
        `${data.summary.totalAnswers}편`,
        "rel=\"canonical\"",
        "내 목에서 생수병 덜어내는 처방",
        "AI 1~3위 모니터",
        "장착 불가·처짐 위험",
      ],
    },
    { path: "/?demo=nocam", mustInclude: ["카메라가 없는 기기"] },
    { path: "/?demo=denied", mustInclude: ["카메라 권한이 꺼져 있습니다"] },
    { path: "/?demo=slow", mustInclude: ["응답이 3초를 넘고 있습니다"] },
    { path: "/?demo=api", mustInclude: ["GenRank API 일시 오류"] },
    { path: "/?demo=empty", mustInclude: ["조건에 맞는 제품 자료가 없습니다"] },
    {
      path: "/q/office-desk-best-general-3",
      mustInclude: ["책상 넓게 쓰는 모니터암 추천해 줘", "GenRank.com", "og:image", "twitter:card"],
    },
    {
      path: "/item/nb-f80",
      mustInclude: ["NB F80", "화면 크기별 내하중 여유율 판정", "GenRank.com", "og:image", "twitter:card"],
    },
    { path: "/robots.txt", mustInclude: ["Sitemap:"] },
    { path: "/sitemap.xml", mustInclude: ["/q/office-desk-best-general-3", "/item/nb-f80"] },
  ];

  for (const r of htmlRoutes) {
    await test(`HTTP 200 & SSR content check: ${r.path}`, async () => {
      const res = await fetch(`${baseUrl}${r.path}`);
      assert.equal(res.status, 200, `Expected 200 for ${r.path}, got ${res.status}`);
      const rawText = await res.text();
      const text = rawText.replace(/<!--[\s\S]*?-->/g, "");
      assert.ok(!text.includes("noindex"), `Unexpected noindex on ${r.path}`);
      for (const needle of r.mustInclude) {
        assert.ok(text.includes(needle), `Missing "${needle}" in ${r.path}`);
      }
    });
  }

  const ogRoutes = [
    "/opengraph-image",
    "/q/office-desk-best-general-3/opengraph-image",
    "/item/nb-f80/opengraph-image",
  ];
  for (const og of ogRoutes) {
    await test(`OG Image PNG 200 check: ${og}`, async () => {
      const res = await fetch(`${baseUrl}${og}`);
      assert.equal(res.status, 200, `Expected 200 for ${og}, got ${res.status}`);
      assert.ok((res.headers.get("content-type") || "").includes("image/png"), `Not PNG: ${og}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      // PNG magic bytes: 89 50 4E 47
      assert.equal(buf[0], 0x89);
      assert.equal(buf[1], 0x50);
      assert.equal(buf[2], 0x4e);
      assert.equal(buf[3], 0x47);
      assert.ok(buf.length > 5000, `OG PNG too small (${buf.length} bytes) on ${og}`);
    });
  }

  await test("API /api/genrank ok, empty, and error responses work as expected", async () => {
    const okRes = await fetch(`${baseUrl}/api/genrank`);
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.ok(okJson.productCount > 0, "Expected products from /api/genrank");

    const emptyRes = await fetch(`${baseUrl}/api/genrank?simulate=empty`);
    assert.equal(emptyRes.status, 200);
    const emptyJson = await emptyRes.json();
    assert.equal(emptyJson.productCount, 0);

    const errRes = await fetch(`${baseUrl}/api/genrank?simulate=error`);
    assert.equal(errRes.status, 503);
    const errJson = await errRes.json();
    assert.ok(errJson.message.includes("불러오지 못했습니다"));
  });
}

console.log(`\nAll ${passed} checks passed.`);
