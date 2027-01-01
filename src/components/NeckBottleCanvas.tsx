"use client";

import { useEffect, useRef } from "react";
import { calcCervicalLoadKg, getPostureSeverity } from "@/lib/ergonomics";

interface NeckBottleCanvasProps {
  angleDeg: number;
  afterAngleDeg?: number;
  previewApplied?: boolean;
  onDragAngle?: (deg: number) => void;
  productName?: string;
  savedKg?: number;
}

interface BottleBody {
  x: number;
  y: number;
  vy: number;
  rot: number;
  targetX: number;
  targetY: number;
  settled: boolean;
}

interface FlyingBottle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  alpha: number;
}

export function NeckBottleCanvas({
  angleDeg,
  afterAngleDeg,
  previewApplied = false,
  onDragAngle,
  productName,
  savedKg = 0,
}: NeckBottleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<boolean>(false);
  const bottlesRef = useRef<BottleBody[]>([]);
  const initializedRef = useRef<boolean>(false);
  const flyingRef = useRef<FlyingBottle[]>([]);
  const displayAngle = previewApplied && typeof afterAngleDeg === "number" ? afterAngleDeg : angleDeg;
  const targetAngleRef = useRef<number>(displayAngle);
  const currentAngleRef = useRef<number>(displayAngle);

  useEffect(() => {
    targetAngleRef.current = Math.max(0, Math.min(60, displayAngle));
  }, [displayAngle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 340;
      const cssH = 230;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Smoothly interpolate visual angle
      currentAngleRef.current += (targetAngleRef.current - currentAngleRef.current) * 0.2;
      const deg = currentAngleRef.current;
      const loadKg = calcCervicalLoadKg(deg);
      const sev = getPostureSeverity(deg);
      const bottleCount = Math.max(2, Math.round(loadKg / 2));

      const color =
        sev.level === "danger" ? "#f04452" : sev.level === "caution" ? "#d97706" : "#03a66d";

      // Clear background
      ctx.fillStyle = "#f8f9fb";
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle millimeter ruler ticks along bottom
      ctx.strokeStyle = "#e5e8eb";
      ctx.lineWidth = 1;
      for (let x = 16; x < cssW - 16; x += 12) {
        const tall = (x - 16) % 60 === 0;
        ctx.beginPath();
        ctx.moveTo(x, cssH - 8);
        ctx.lineTo(x, cssH - (tall ? 18 : 13));
        ctx.stroke();
      }

      // Person shoulder pivot on left side
      const px = Math.round(cssW * 0.28);
      const py = 178;
      const neckLen = 58;
      const rad = (deg * Math.PI) / 180;
      const headX = px + neckLen * Math.sin(rad);
      const headY = py - neckLen * Math.cos(rad);

      // Protractor arc (0..60 deg)
      const arcR = 80;
      ctx.beginPath();
      ctx.arc(px, py, arcR, -Math.PI / 2, -Math.PI / 2 + Math.PI / 3);
      ctx.strokeStyle = "#e5e8eb";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.stroke();

      if (deg > 0.5) {
        ctx.beginPath();
        ctx.arc(px, py, arcR, -Math.PI / 2, -Math.PI / 2 + rad);
        ctx.strokeStyle = color;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Vertical 0 deg reference line
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - arcR - 10);
      ctx.stroke();
      ctx.restore();

      // Torso silhouette
      ctx.fillStyle = "#e5e8eb";
      ctx.beginPath();
      ctx.moveTo(px - 26, cssH - 18);
      ctx.lineTo(px - 17, py + 4);
      ctx.quadraticCurveTo(px, py - 5, px + 18, py + 8);
      ctx.lineTo(px + 22, cssH - 18);
      ctx.closePath();
      ctx.fill();

      // Neck & head
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(headX, headY);
      ctx.stroke();

      ctx.fillStyle = "#191f28";
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();

      // Head circle (draggable handle!)
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(rad);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eye
      ctx.fillStyle = "#191f28";
      ctx.beginPath();
      ctx.arc(8, -2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Sync 2L water bottles stack on right side (physical gravity drop!)
      const stackBaseX = Math.round(cssW * 0.66);
      const stackBaseY = cssH - 22;
      const cols = 4;
      const bw = 20;
      const bh = 38;
      const gapX = 5;
      const gapY = 4;

      const list = bottlesRef.current;
      const isInitialFill = !initializedRef.current && list.length === 0;
      while (list.length < bottleCount) {
        const idx = list.length;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const tx = stackBaseX + (col - 1.5) * (bw + gapX);
        const ty = stackBaseY - row * (bh + gapY) - bh;
        list.push({
          x: tx,
          y: isInitialFill ? ty : -40 - (idx % 3) * 28,
          vy: 0,
          rot: isInitialFill ? 0 : (Math.random() - 0.5) * 0.14,
          targetX: tx,
          targetY: ty,
          settled: isInitialFill,
        });
      }
      initializedRef.current = true;
      if (list.length > bottleCount) {
        const removed = list.splice(bottleCount);
        for (const r of removed) {
          flyingRef.current.push({
            x: r.x,
            y: r.y + bh / 2,
            vx: 2.4 + Math.random() * 4.5,
            vy: -5.5 - Math.random() * 4.5,
            rot: (Math.random() - 0.5) * 0.3,
            vrot: 0.08 + Math.random() * 0.14,
            alpha: 1,
          });
        }
      }

      // Draw load platform / scale bar under bottles
      const platformW = cols * (bw + gapX) + 18;
      ctx.fillStyle = "#191f28";
      ctx.beginPath();
      ctx.roundRect(stackBaseX - platformW / 2, stackBaseY, platformW, 6, 3);
      ctx.fill();

      // Update & draw each 2L water bottle with gravity bounce & danger shake
      const shake = sev.level === "danger" ? Math.sin(now * 0.035) * 1.4 : 0;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        b.targetX = stackBaseX + (col - 1.5) * (bw + gapX);
        b.targetY = stackBaseY - row * (bh + gapY) - bh;
        b.x += (b.targetX - b.x) * 0.25;

        if (!b.settled || b.y < b.targetY - 0.5) {
          b.vy += 1.35; // gravity
          b.y += b.vy;
          if (b.y >= b.targetY) {
            b.y = b.targetY;
            b.vy = -b.vy * 0.28;
            if (Math.abs(b.vy) < 1.2) {
              b.vy = 0;
              b.settled = true;
            }
          }
        } else {
          b.y += (b.targetY - b.y) * 0.3;
        }

        ctx.save();
        ctx.translate(b.x + shake, b.y + bh / 2);
        ctx.rotate(b.settled ? 0 : b.rot);

        // Bottle body (clean architectural vector 2L bottle)
        ctx.fillStyle = sev.level === "danger" ? "#ffe3e6" : sev.level === "caution" ? "#fef3c7" : "#d1fae5";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2 + 6, bw, bh - 6, 4);
        ctx.fill();
        ctx.stroke();

        // Water fill inside bottle
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(-bw / 2 + 2, -bh / 2 + 15, bw - 4, bh - 17);
        ctx.globalAlpha = 1;

        // Bottle cap
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(-5, -bh / 2 + 1, 10, 5, 1.5);
        ctx.fill();

        // "2L" label
        ctx.fillStyle = "#191f28";
        ctx.font = "700 8px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("2L", 0, 5);
        ctx.restore();
      }

      // Draw bottles flying off when load decreases
      const flying = flyingRef.current;
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.x += f.vx;
        f.y += f.vy;
        f.vy += 0.42;
        f.rot += f.vrot;
        f.alpha -= 0.032;
        if (f.alpha <= 0) {
          flying.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.alpha);
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.fillStyle = "#d1fae5";
        ctx.strokeStyle = "#03a66d";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2 + 6, bw, bh - 6, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#03a66d";
        ctx.beginPath();
        ctx.roundRect(-5, -bh / 2 + 1, 10, 5, 1.5);
        ctx.fill();
        ctx.restore();
      }

      // Top-left drag hint & top-right bottle count badge
      ctx.fillStyle = "#4e5968";
      ctx.font = "600 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        previewApplied && productName ? `${productName} 적용 후 자세` : "머리를 끌어 목 각도를 꺾어 보세요",
        14,
        22,
      );

      ctx.fillStyle = color;
      ctx.font = "800 12px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`2L 생수 ${bottleCount}병 (${loadKg}kg)`, cssW - 14, 22);

      if (productName && savedKg > 0 && typeof afterAngleDeg === "number") {
        ctx.fillStyle = "#03a66d";
        ctx.font = "700 11px sans-serif";
        ctx.textAlign = "right";
        const savedBottles = Math.max(1, Math.round(savedKg / 2));
        ctx.fillText(
          previewApplied
            ? `2L 생수 ${savedBottles}병 덜어냄 (-${savedKg}kg)`
            : `${productName} 쓰면 -${savedBottles}병 (-${savedKg}kg)`,
          cssW - 14,
          38,
        );
      }

      rafId = requestAnimationFrame(render);
    };

    render(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [afterAngleDeg, previewApplied, productName, savedKg]);

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !onDragAngle) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const px = rect.width * 0.28;
    const py = 178;
    const dx = x - px;
    const dy = py - y;
    if (dy <= 5 && dx <= 0) return;
    const rad = Math.atan2(dx, Math.max(8, dy));
    const deg = Math.max(0, Math.min(60, Math.round((rad * 180) / Math.PI)));
    onDragAngle(deg);
  };

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-[#e5e8eb] bg-[#f8f9fb] touch-none">
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateAngleFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateAngleFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="w-full h-[230px] block cursor-grab active:cursor-grabbing"
        aria-label={`현재 목 각도 ${Math.round(angleDeg)}도, 2L 생수병 ${Math.max(2, Math.round(calcCervicalLoadKg(angleDeg) / 2))}병 무게 시각화. 드래그하여 각도를 조절할 수 있습니다.`}
      />
    </div>
  );
}
