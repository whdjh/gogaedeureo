#!/usr/bin/env node
/**
 * Captures verified desktop (1280x900) and mobile (390x844) screenshots via Chrome CDP
 * and asserts zero horizontal overflow across 360px / 390px / 768px / 1280px.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const TARGET_URL = process.argv[2] || "http://127.0.0.1:3099";
const CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9229;
const OUT_DIR = path.resolve(process.cwd(), "docs");
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  CHROME_BIN,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    `--remote-debugging-port=${PORT}`,
    "--user-data-dir=/tmp/chrome-gogaedeureo-cdp",
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(150);
  }
  throw new Error("Chrome CDP did not start in time");
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          ws.close();
        },
      });
    });

    ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    });

    ws.addEventListener("error", reject);
  });
}

try {
  const wsUrl = await getWsUrl();
  const cdp = await createCdpClient(wsUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  const viewports = [
    { name: "desktop-1280.png", width: 1280, height: 900, mobile: false, dpr: 2, save: true },
    { name: "mobile-390.png", width: 390, height: 844, mobile: true, dpr: 2, save: true },
    { name: "mobile-360", width: 360, height: 780, mobile: true, dpr: 2, save: false },
    { name: "tablet-768", width: 768, height: 900, mobile: false, dpr: 2, save: false },
  ];

  for (const vp of viewports) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: vp.dpr,
      mobile: vp.mobile,
    });
    await cdp.send("Page.navigate", { url: TARGET_URL });
    await sleep(1400);

    const check = await cdp.send("Runtime.evaluate", {
      expression: `JSON.stringify({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth })`,
      returnByValue: true,
    });
    const metrics = JSON.parse(check.result.value);
    console.log(`Viewport ${vp.width}x${vp.height}:`, metrics);
    if (metrics.overflow > 1) {
      throw new Error(`Horizontal overflow ${metrics.overflow}px at ${vp.width}px`);
    }

    if (vp.save) {
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(OUT_DIR, vp.name), Buffer.from(shot.data, "base64"));
      console.log(`Saved docs/${vp.name}`);
    }
  }

  cdp.close();
} finally {
  chrome.kill();
}
