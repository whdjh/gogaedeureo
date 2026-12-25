export type ScreenDeviceId = "laptop-14" | "laptop-16" | "monitor-24" | "monitor-27" | "monitor-32";

export interface ScreenDeviceSpec {
  id: ScreenDeviceId;
  label: string;
  shortLabel: string;
  kind: "laptop" | "monitor";
  inches: number;
  typicalWeightKg: number;
  defaultTopHeightCm: number; // screen top height above desk without arm/stand
  viewingDistanceCm: number;
}

export const SCREEN_DEVICES: ScreenDeviceSpec[] = [
  {
    id: "laptop-14",
    label: "14인치 노트북",
    shortLabel: "14\" 노트북",
    kind: "laptop",
    inches: 14,
    typicalWeightKg: 1.3,
    defaultTopHeightCm: 21,
    viewingDistanceCm: 50,
  },
  {
    id: "laptop-16",
    label: "16인치 노트북",
    shortLabel: "16\" 노트북",
    kind: "laptop",
    inches: 16,
    typicalWeightKg: 1.7,
    defaultTopHeightCm: 24,
    viewingDistanceCm: 55,
  },
  {
    id: "monitor-24",
    label: "24인치 모니터",
    shortLabel: "24\" 모니터",
    kind: "monitor",
    inches: 24,
    typicalWeightKg: 3.6,
    defaultTopHeightCm: 41,
    viewingDistanceCm: 60,
  },
  {
    id: "monitor-27",
    label: "27인치 모니터",
    shortLabel: "27\" 모니터",
    kind: "monitor",
    inches: 27,
    typicalWeightKg: 4.8,
    defaultTopHeightCm: 45,
    viewingDistanceCm: 65,
  },
  {
    id: "monitor-32",
    label: "32인치 모니터",
    shortLabel: "32\" 모니터",
    kind: "monitor",
    inches: 32,
    typicalWeightKg: 7.2,
    defaultTopHeightCm: 49,
    viewingDistanceCm: 75,
  },
];

export function getScreenDevice(id: ScreenDeviceId): ScreenDeviceSpec {
  return SCREEN_DEVICES.find((d) => d.id === id) || SCREEN_DEVICES[3];
}

/**
 * Hansraj, K. K. (2014). Assessment of stresses in the cervical spine caused by
 * posture and position of the head. Surgical Technology International, 25, 277-279.
 */
const HANSRAJ_POINTS: Array<[number, number]> = [
  [0, 4.5],
  [15, 12.2],
  [30, 18.1],
  [45, 22.2],
  [60, 27.2],
];

export function calcCervicalLoadKg(angleDeg: number): number {
  const clamped = Math.max(0, Math.min(60, angleDeg));
  for (let i = 0; i < HANSRAJ_POINTS.length - 1; i++) {
    const [a0, w0] = HANSRAJ_POINTS[i];
    const [a1, w1] = HANSRAJ_POINTS[i + 1];
    if (clamped >= a0 && clamped <= a1) {
      const t = (clamped - a0) / (a1 - a0);
      return Number((w0 + t * (w1 - w0)).toFixed(1));
    }
  }
  return 27.2;
}

export function getPostureSeverity(angleDeg: number): {
  level: "safe" | "caution" | "danger";
  label: string;
  summary: string;
} {
  if (angleDeg <= 12) {
    return {
      level: "safe",
      label: "적정 범위",
      summary: "목에 걸리는 하중이 정상 범위(4.5~10kg)입니다.",
    };
  }
  if (angleDeg <= 24) {
    return {
      level: "caution",
      label: "주의 구간",
      summary: "고개가 숙여져 평소보다 2~3배 무거운 하중이 목에 걸립니다.",
    };
  }
  return {
    level: "danger",
    label: "거북목 위험",
    summary: "경추 하중이 15kg을 넘습니다. 화면 높이를 지금 바로 올려야 합니다.",
  };
}

/**
 * Estimates seated eye height above desk surface (cm) based on user height and desk height.
 * Baseline: 170cm adult at 72cm desk -> eye height above floor ~120cm -> ~48cm above desk.
 */
export function calcTargetEyeHeightAboveDesk(userHeightCm: number, deskHeightCm: number): number {
  const seatedEyeFromFloor = 45 + userHeightCm * 0.44;
  return Math.max(25, Math.min(70, Math.round(seatedEyeFromFloor - deskHeightCm)));
}

/**
 * Estimates initial neck tilt angle (deg) from desk height, user height, and screen device.
 */
export function estimateNeckAngleFromDesk(
  device: ScreenDeviceSpec,
  userHeightCm: number,
  deskHeightCm: number,
): number {
  const eyeAboveDesk = calcTargetEyeHeightAboveDesk(userHeightCm, deskHeightCm);
  const dropCm = Math.max(0, eyeAboveDesk - device.defaultTopHeightCm);
  const rad = Math.atan(dropCm / device.viewingDistanceCm);
  return Math.max(5, Math.min(55, Math.round((rad * 180) / Math.PI) + 5));
}

/**
 * Calculates required screen lift (cm) to bring the user's gaze to a neutral ~5 deg angle.
 */
export function calcRequiredLiftCm(params: {
  measuredAngleDeg: number;
  device: ScreenDeviceSpec;
  userHeightCm: number;
  deskHeightCm: number;
  useMeasuredAngle: boolean;
}): {
  neededLiftCm: number;
  targetTopHeightCm: number;
  booksToStack: number;
  waterBottles2L: number;
} {
  const { measuredAngleDeg, device, userHeightCm, deskHeightCm, useMeasuredAngle } = params;
  const targetEyeAboveDesk = calcTargetEyeHeightAboveDesk(userHeightCm, deskHeightCm);

  let neededLiftCm: number;
  if (useMeasuredAngle) {
    const excessDeg = Math.max(0, measuredAngleDeg - 5);
    const rad = (excessDeg * Math.PI) / 180;
    neededLiftCm = Math.round(device.viewingDistanceCm * Math.tan(rad));
  } else {
    // Geometry fallback from desk height + user height + device default height
    neededLiftCm = Math.max(0, targetEyeAboveDesk - device.defaultTopHeightCm);
  }

  const clampedLift = Math.max(0, Math.min(40, neededLiftCm));
  const loadKg = calcCervicalLoadKg(measuredAngleDeg);

  return {
    neededLiftCm: clampedLift,
    targetTopHeightCm: device.defaultTopHeightCm + clampedLift,
    booksToStack: Math.ceil(clampedLift / 2.5),
    waterBottles2L: Number((loadKg / 2).toFixed(1)),
  };
}

/**
 * Given a product's max lift / max screen top height above desk, estimates resulting angle & saved kg.
 */
export function simulatePostureImprovement(params: {
  currentAngleDeg: number;
  neededLiftCm: number;
  productLiftCm: number;
  viewingDistanceCm: number;
}): {
  afterAngleDeg: number;
  beforeLoadKg: number;
  afterLoadKg: number;
  savedKg: number;
  reachesEyeLevel: boolean;
  shortfallCm: number;
} {
  const { currentAngleDeg, neededLiftCm, productLiftCm, viewingDistanceCm } = params;
  const shortfallCm = Math.max(0, neededLiftCm - productLiftCm);
  const reachesEyeLevel = shortfallCm <= 2;

  let afterAngleDeg: number;
  if (reachesEyeLevel) {
    afterAngleDeg = Math.min(currentAngleDeg, 5);
  } else {
    const rad = Math.atan(shortfallCm / viewingDistanceCm);
    afterAngleDeg = Math.min(currentAngleDeg, Math.max(5, Math.round((rad * 180) / Math.PI) + 5));
  }

  const beforeLoadKg = calcCervicalLoadKg(currentAngleDeg);
  const afterLoadKg = calcCervicalLoadKg(afterAngleDeg);
  const savedKg = Number(Math.max(0, beforeLoadKg - afterLoadKg).toFixed(1));

  return {
    afterAngleDeg,
    beforeLoadKg,
    afterLoadKg,
    savedKg,
    reachesEyeLevel,
    shortfallCm,
  };
}

export function evaluateLoadDurability(params: {
  deviceWeightKg: number;
  minLoadKg?: number;
  maxLoadKg?: number;
}): {
  status: "good" | "tight" | "overload" | "too-light" | "na";
  label: string;
  ratioPct: number | null;
} {
  const { deviceWeightKg, minLoadKg = 0, maxLoadKg } = params;
  if (!maxLoadKg) {
    return { status: "na", label: "하중 무관", ratioPct: null };
  }
  const ratioPct = Math.round((deviceWeightKg / maxLoadKg) * 100);
  if (deviceWeightKg < minLoadKg) {
    return {
      status: "too-light",
      label: `최소 하중(${minLoadKg}kg) 미달 — 위로 들릴 수 있음`,
      ratioPct,
    };
  }
  if (ratioPct > 85) {
    return {
      status: "overload",
      label: `내하중 ${ratioPct}% — 처짐 위험 (헤비 암 권장)`,
      ratioPct,
    };
  }
  if (ratioPct > 70) {
    return {
      status: "tight",
      label: `내하중 ${ratioPct}% — 사용 가능 (장력 조절 필요)`,
      ratioPct,
    };
  }
  return {
    status: "good",
    label: `내하중 ${ratioPct}% 여유 — 오래 써도 안정적`,
    ratioPct,
  };
}

export function formatKrw(amount: number): string {
  if (amount >= 10000) {
    const man = Math.round(amount / 1000) / 10;
    return `${man % 1 === 0 ? man.toFixed(0) : man.toFixed(1)}만 원`;
  }
  return `${amount.toLocaleString("ko-KR")}원`;
}
