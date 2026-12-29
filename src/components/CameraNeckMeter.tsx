"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface CameraNeckMeterProps {
  angleDeg: number;
  onAngleChange: (deg: number, fromCamera: boolean) => void;
  demoMode?: string | null;
}

type CamStatus = "idle" | "loading" | "running" | "denied" | "nocam" | "error";

export function CameraNeckMeter({ angleDeg, onAngleChange, demoMode }: CameraNeckMeterProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);
  const landmarkerRef = useRef<{
    detectForVideo: (video: HTMLVideoElement, timestampMs: number) => {
      facialTransformationMatrixes?: Array<{ data: number[] }>;
    };
    close: () => void;
  } | null>(null);

  const baselinePitchRef = useRef<number | null>(null);
  const rawPitchRef = useRef<number>(0);
  const smoothAngleRef = useRef<number>(angleDeg);
  const lastEmitRef = useRef<number>(0);
  const lastFaceSeenRef = useRef<number>(0);
  const lockedRef = useRef<boolean>(false);

  const [status, setStatus] = useState<CamStatus>(
    demoMode === "nocam" ? "nocam" : demoMode === "denied" ? "denied" : "idle",
  );
  const [errorDetail, setErrorDetail] = useState<string>("");
  const [isCalibrated, setIsCalibrated] = useState<boolean>(false);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [faceLost, setFaceLost] = useState<boolean>(false);
  const [lookingUp, setLookingUp] = useState<boolean>(false);
  const [slowNotice, setSlowNotice] = useState<boolean>(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState<boolean>(false);
  const [privacyBlur, setPrivacyBlur] = useState<boolean>(true);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent || "";
      if (/KAKAOTALK|Instagram|FBAN|FBAV|NAVER|Line\//i.test(ua)) {
        setIsInAppBrowser(true);
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    lockedRef.current = false;
    setIsLocked(false);
    setFaceLost(false);
    setLookingUp(false);
    setStatus("idle");
    setSlowNotice(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
      try {
        landmarkerRef.current?.close();
      } catch {}
    };
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("nocam");
      setErrorDetail("이 브라우저에서는 카메라를 열 수 없습니다. 아래 슬라이더로 바로 맞춰 보세요.");
      return;
    }

    setStatus("loading");
    setErrorDetail("");
    setSlowNotice(false);
    setFaceLost(false);
    setLookingUp(false);
    baselinePitchRef.current = null;
    lockedRef.current = false;
    setIsCalibrated(false);
    setIsLocked(false);

    const slowTimer = window.setTimeout(() => {
      if (mountedRef.current) setSlowNotice(true);
    }, 3000);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 480 },
          height: { ideal: 360 },
        },
        audio: false,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        window.clearTimeout(slowTimer);
        return;
      }
      streamRef.current = stream;

      if (!landmarkerRef.current) {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm",
        );
        const created = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFacialTransformationMatrixes: true,
        });
        if (!mountedRef.current) {
          created.close();
          stream.getTracks().forEach((t) => t.stop());
          window.clearTimeout(slowTimer);
          return;
        }
        landmarkerRef.current = created;
      }

      window.clearTimeout(slowTimer);
      setSlowNotice(false);

      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      lastFaceSeenRef.current = performance.now();
      setStatus("running");

      const loop = () => {
        if (!mountedRef.current) return;
        const v = videoRef.current;
        const lm = landmarkerRef.current;
        if (!v || !lm || v.readyState < 2) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }

        const now = performance.now();
        try {
          const result = lm.detectForVideo(v, now);
          const mat = result.facialTransformationMatrixes?.[0]?.data;
          if (mat && mat.length >= 11) {
            lastFaceSeenRef.current = now;
            setFaceLost(false);

            // Yaw-invariant downward pitch from column-major 4x4 matrix:
            // Forward (+Z) vector is (mat[8], mat[9], mat[10]).
            // Nodding chin DOWN makes mat[9] negative, so -mat[9] is positive downward flexion.
            const pitchRad = Math.atan2(-mat[9], Math.hypot(mat[8], mat[10]));
            const downwardPitchDeg = (pitchRad * 180) / Math.PI;
            rawPitchRef.current = downwardPitchDeg;

            if (baselinePitchRef.current === null) {
              baselinePitchRef.current = downwardPitchDeg;
            }

            if (!lockedRef.current) {
              const signedDelta = downwardPitchDeg - baselinePitchRef.current;
              const isTiltedUp = signedDelta < -4;
              setLookingUp(isTiltedUp);

              const clampedDown = Math.max(0, Math.min(60, signedDelta));
              smoothAngleRef.current = smoothAngleRef.current * 0.78 + clampedDown * 0.22;

              if (now - lastEmitRef.current > 90) {
                lastEmitRef.current = now;
                onAngleChange(Math.round(smoothAngleRef.current), true);
              }
            }
          } else if (now - lastFaceSeenRef.current > 1500) {
            setFaceLost(true);
          }
        } catch {}

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      window.clearTimeout(slowTimer);
      if (!mountedRef.current) return;
      setSlowNotice(false);
      stopCamera();
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setStatus("denied");
        setErrorDetail("카메라 권한이 꺼져 있습니다. 아래 슬라이더로 바로 계산할 수 있습니다.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setStatus("nocam");
        setErrorDetail("카메라가 없는 기기입니다. 아래 슬라이더로 지금 내 고개 각도를 직접 맞춰 보세요.");
      } else {
        setStatus("error");
        setErrorDetail("카메라 측정 모델을 불러오지 못했습니다. 아래 슬라이더로 바로 사용해 보세요.");
      }
    }
  }, [onAngleChange, stopCamera]);

  const calibrateZero = useCallback(() => {
    baselinePitchRef.current = rawPitchRef.current;
    smoothAngleRef.current = 0;
    lockedRef.current = false;
    setIsCalibrated(true);
    setIsLocked(false);
    setLookingUp(false);
    onAngleChange(0, true);
  }, [onAngleChange]);

  const lockMeasurement = useCallback(() => {
    lockedRef.current = true;
    setIsLocked(true);
    onAngleChange(Math.round(smoothAngleRef.current), true);
  }, [onAngleChange]);

  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  return (
    <div className="space-y-3">
      {isInAppBrowser && status === "idle" && (
        <div role="status" className="rounded-xl bg-[#fef7e6] text-[#92400e] px-3.5 py-2 text-xs leading-relaxed">
          인앱 브라우저에서는 카메라가 막힐 수 있습니다. Safari/Chrome으로 열거나 아래 슬라이더를 움직여 보세요.
        </div>
      )}

      {/* Live video preview with eye-level alignment guide & privacy blur overlay */}
      <div className={status === "running" ? "relative rounded-2xl overflow-hidden bg-[#191f28]" : "hidden"}>
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full max-h-[240px] object-cover -scale-x-100 block transition-all ${
            privacyBlur ? "blur-md scale-105 opacity-70" : ""
          }`}
        />
        <div className="pointer-events-none absolute inset-x-0 top-[42%] border-t border-dashed border-white/80 flex justify-end px-3">
          <span className="-mt-5 rounded bg-[#191f28]/80 px-2 py-0.5 text-[10px] font-medium text-white">
            눈높이 수평 기준선
          </span>
        </div>
        <div className="absolute top-3 left-3 right-24 rounded-full bg-[#191f28]/85 text-white px-3 py-1 text-xs font-semibold tabular-nums truncate">
          {faceLost
            ? "얼굴이 보이지 않습니다 — 정면을 맞춰 주세요"
            : isLocked
              ? `확정됨: ${angleDeg}°`
              : lookingUp && isCalibrated
                ? "고개가 위로 들려 있습니다 (0°)"
                : isCalibrated
                  ? `측정 중 ${angleDeg}° — 평소처럼 화면을 보세요`
                  : "1단계: 정면(수평) 보고 아래 0° 기준 잡기"}
        </div>
        <button
          type="button"
          onClick={() => setPrivacyBlur((v) => !v)}
          className="absolute top-3 right-3 rounded-full bg-white/90 text-[#191f28] px-2.5 py-1 text-[11px] font-bold hover:bg-white cursor-pointer"
        >
          {privacyBlur ? "얼굴 가림 ON" : "얼굴 보기"}
        </button>
      </div>

      {/* Primary CTA */}
      {status !== "running" ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={startCamera}
            disabled={status === "loading"}
            className="flex-1 min-h-[48px] rounded-2xl bg-[#191f28] text-white text-[14px] sm:text-[15px] font-semibold tracking-tight hover:bg-[#333d4b] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {status === "loading" ? "카메라 측정 준비 중…" : "전면 카메라로 3초 목 각도 재기"}
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="shrink-0 min-h-[48px] px-3.5 rounded-2xl bg-[#f2f4f6] text-[#4e5968] text-xs font-semibold hover:bg-[#e5e8eb] cursor-pointer"
          >
            {guideOpen ? "닫기" : "측정 팁"}
          </button>
        </div>
      ) : !isCalibrated ? (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={calibrateZero}
            disabled={faceLost}
            className="col-span-2 min-h-[48px] rounded-2xl bg-[#03a66d] text-white text-sm font-bold hover:bg-[#028c5c] disabled:opacity-50 transition-colors cursor-pointer"
          >
            ① 정면 보고 0° 기준 잡기
          </button>
          <button
            type="button"
            onClick={stopCamera}
            className="min-h-[48px] rounded-2xl bg-[#f2f4f6] text-[#4e5968] text-sm font-semibold hover:bg-[#e5e8eb] cursor-pointer"
          >
            끄기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={isLocked ? calibrateZero : lockMeasurement}
            className={`col-span-2 min-h-[48px] rounded-2xl text-white text-sm font-bold transition-colors cursor-pointer ${
              isLocked ? "bg-[#191f28] hover:bg-[#333d4b]" : "bg-[#03a66d] hover:bg-[#028c5c]"
            }`}
          >
            {isLocked ? "0°부터 다시 재기" : `② 지금 각도(${angleDeg}°) 확정하기`}
          </button>
          <button
            type="button"
            onClick={stopCamera}
            className="min-h-[48px] rounded-2xl bg-[#f2f4f6] text-[#4e5968] text-sm font-semibold hover:bg-[#e5e8eb] cursor-pointer"
          >
            끄기
          </button>
        </div>
      )}

      {/* Optional collapsible camera guide (never blocks first-screen immediate use) */}
      {(guideOpen || status === "running") && (
        <div className="rounded-2xl bg-[#f8f9fb] border border-[#e5e8eb] px-3.5 py-2.5 text-[11px] text-[#4e5968] leading-relaxed">
          <strong className="text-[#191f28]">0° 기준:</strong> 화면은 평소 위치 그대로 두고, 허리를 펴 정면(주소창 눈높이)을 본 채{" "}
          <strong className="text-[#03a66d]">0° 기준 잡기</strong> → 평소처럼 본문을 내려다보면 각도가 잽니다. (얼굴 가림 ON · 서버 전송 없음)
        </div>
      )}

      {slowNotice && status === "loading" && (
        <div role="status" className="rounded-xl bg-[#fef7e6] text-[#92400e] px-3.5 py-2.5 text-xs leading-relaxed">
          연결이 느려 얼굴 각도 측정 모델을 불러오는 중입니다. 기다리는 동안 아래 슬라이더로 먼저 계산할 수 있습니다.
        </div>
      )}

      {(status === "denied" || status === "nocam" || status === "error") && (
        <div role="alert" className="rounded-xl bg-[#fff0f1] text-[#c81e2b] px-3.5 py-2.5 text-xs leading-relaxed">
          {errorDetail ||
            (status === "nocam"
              ? "카메라가 없는 기기입니다. 아래 슬라이더로 지금 내 고개 각도를 직접 맞춰 보세요."
              : "카메라 권한이 꺼져 있습니다. 아래 슬라이더로 바로 계산할 수 있습니다.")}
        </div>
      )}

      {/* Clean tactile slider */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="angle-slider" className="font-medium text-[#4e5968]">
            카메라 없이 직접 각도 맞춰 보기
          </label>
          <span className="tabular-nums font-semibold text-[#191f28]">{angleDeg}°</span>
        </div>
        <input
          id="angle-slider"
          type="range"
          min={0}
          max={60}
          step={1}
          value={angleDeg}
          onChange={(e) => {
            lockedRef.current = true;
            setIsLocked(true);
            onAngleChange(Number(e.target.value), false);
          }}
          className="w-full"
        />
        <div className="flex justify-between text-[11px] text-[#8b95a1] tabular-nums">
          <span>0° 정면</span>
          <span>15°</span>
          <span>30° 거북목</span>
          <span>45°</span>
          <span>60°</span>
        </div>
      </div>

      <p className="text-[11px] text-[#8b95a1] text-center">
        카메라 영상은 서버로 보내지 않고 기기 안에서만 계산합니다.
      </p>
    </div>
  );
}
