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

  const [status, setStatus] = useState<CamStatus>(
    demoMode === "nocam" ? "nocam" : demoMode === "denied" ? "denied" : "idle",
  );
  const [errorDetail, setErrorDetail] = useState<string>("");
  const [isCalibrated, setIsCalibrated] = useState<boolean>(false);
  const [slowNotice, setSlowNotice] = useState<boolean>(false);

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
    setStatus("idle");
    setSlowNotice(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      try {
        landmarkerRef.current?.close();
      } catch {}
    };
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("nocam");
      setErrorDetail("이 브라우저에서는 카메라 API를 사용할 수 없습니다. 아래 각도 슬라이더로 바로 계산할 수 있습니다.");
      return;
    }

    setStatus("loading");
    setErrorDetail("");
    setSlowNotice(false);
    baselinePitchRef.current = null;
    setIsCalibrated(false);

    const slowTimer = window.setTimeout(() => setSlowNotice(true), 3000);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 480 },
          height: { ideal: 360 },
        },
        audio: false,
      });
      streamRef.current = stream;

      if (!landmarkerRef.current) {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm",
        );
        landmarkerRef.current = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFacialTransformationMatrixes: true,
        });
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
      setStatus("running");

      const loop = () => {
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
            // Column-major 4x4 rotation matrix: pitch (tilting chin down increases negative/positive depending on sign)
            // mat[6] = sin(pitch), mat[10] = cos(pitch) -> downward nod yields negative pitch in OpenGL right-handed coords
            const pitchRad = Math.atan2(-mat[6], mat[10]);
            const pitchDeg = (pitchRad * 180) / Math.PI;
            rawPitchRef.current = pitchDeg;

            if (baselinePitchRef.current === null) {
              baselinePitchRef.current = pitchDeg;
            }

            // Downward tilt relative to neutral baseline
            const deltaDown = Math.max(0, Math.min(60, Math.abs(pitchDeg - baselinePitchRef.current)));
            smoothAngleRef.current = smoothAngleRef.current * 0.78 + deltaDown * 0.22;

            if (now - lastEmitRef.current > 90) {
              lastEmitRef.current = now;
              onAngleChange(Math.round(smoothAngleRef.current), true);
            }
          }
        } catch {
          // Ignore transient single-frame detection errors
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      window.clearTimeout(slowTimer);
      setSlowNotice(false);
      stopCamera();
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setStatus("denied");
        setErrorDetail("카메라 권한이 거부되었습니다. 권한을 허용하거나 아래 슬라이더로 내 목 각도를 바로 맞춰 보세요.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setStatus("nocam");
        setErrorDetail("연결된 전면 카메라를 찾지 못했습니다. 아래 슬라이더로 지금 고개 각도를 직접 맞춰 보세요.");
      } else {
        setStatus("error");
        setErrorDetail("카메라 측정 모델을 불러오지 못했습니다. 네트워크 상태를 확인하거나 아래 슬라이더로 바로 사용해 보세요.");
      }
    }
  }, [onAngleChange, stopCamera]);

  const calibrateZero = useCallback(() => {
    baselinePitchRef.current = rawPitchRef.current;
    smoothAngleRef.current = 0;
    setIsCalibrated(true);
    onAngleChange(0, true);
  }, [onAngleChange]);

  return (
    <div className="space-y-3">
      {/* Camera controls */}
      <div className="flex flex-wrap items-center gap-2">
        {status !== "running" ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={status === "loading"}
            className="min-h-[44px] px-4 py-2.5 bg-[#181816] text-[#fdfbf7] text-sm font-semibold tracking-tight hover:bg-[#302f2b] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {status === "loading" ? "측정 준비 중…" : "전면 카메라로 내 목 각도 재기"}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={calibrateZero}
              className="min-h-[44px] px-4 py-2.5 bg-[#1c6b48] text-[#fdfbf7] text-sm font-semibold tracking-tight hover:bg-[#165539] transition-colors cursor-pointer"
            >
              {isCalibrated ? "정면 0° 다시 맞추기" : "정면 보고 0° 기준 잡기"}
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[44px] px-3.5 py-2.5 border border-[#9f9788] text-[#181816] text-sm font-medium hover:bg-[#ede8dc] transition-colors cursor-pointer"
            >
              카메라 끄기
            </button>
          </>
        )}
      </div>

      {/* Privacy & status notices */}
      <p className="text-xs text-[#57534a] leading-relaxed">
        카메라 영상은 서버로 보내지 않고 브라우저 안에서만 각도를 계산합니다.
      </p>

      {slowNotice && status === "loading" && (
        <div
          role="status"
          className="border border-[#a86812] bg-[#f8f0df] px-3 py-2 text-xs text-[#57534a]"
        >
          연결이 느려 얼굴 각도 측정 모델을 불러오는 중입니다. 기다리는 동안 아래 슬라이더로 먼저 계산할 수 있습니다.
        </div>
      )}

      {(status === "denied" || status === "nocam" || status === "error") && (
        <div
          role="alert"
          className="border border-[#c63b29] bg-[#faecea] px-3 py-2.5 text-xs text-[#181816] leading-relaxed"
        >
          {errorDetail ||
            (status === "nocam"
              ? "카메라가 없는 기기입니다. 아래 슬라이더로 지금 내 고개 각도를 직접 맞춰 보세요."
              : "카메라 권한이 꺼져 있습니다. 아래 슬라이더로 바로 계산할 수 있습니다.")}
        </div>
      )}

      {/* Video preview (always mounted in DOM for ref, visible when running) */}
      <div className={status === "running" ? "relative border border-[#181816] bg-[#181816] overflow-hidden" : "hidden"}>
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full max-h-[220px] object-cover -scale-x-100 block"
        />
        <div className="absolute top-2 left-2 bg-[#181816]/85 text-[#fdfbf7] px-2.5 py-1 text-xs tabular-nums">
          실시간 측정 {angleDeg}° {isCalibrated ? "(기준 고정됨)" : "— 정면 보고 기준 잡기 권장"}
        </div>
      </div>

      {/* Always-available manual slider */}
      <div className="pt-2 border-t border-[#d7d0c2]">
        <div className="flex items-center justify-between text-xs text-[#57534a] mb-1.5">
          <label htmlFor="angle-slider" className="font-medium text-[#181816]">
            {status === "running" ? "또는 각도 직접 밀어 보기" : "카메라 없이 지금 내 목 각도 밀어 보기"}
          </label>
          <span className="tabular-nums font-semibold text-[#181816]">{angleDeg}°</span>
        </div>
        <input
          id="angle-slider"
          type="range"
          min={0}
          max={60}
          step={1}
          value={angleDeg}
          onChange={(e) => onAngleChange(Number(e.target.value), false)}
          className="w-full h-2 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#787368] tabular-nums mt-1">
          <span>0° 정면 (4.5kg)</span>
          <span>15° (12.2kg)</span>
          <span>30° (18.1kg)</span>
          <span>45° (22.2kg)</span>
          <span>60° (27.2kg)</span>
        </div>
      </div>
    </div>
  );
}
