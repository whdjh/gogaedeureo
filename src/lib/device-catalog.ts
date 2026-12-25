export interface UserDeviceModel {
  id: string;
  name: string;
  brand: string;
  kind: "laptop" | "monitor";
  inches: number;
  weightKg: number; // VESA panel weight for monitors, total weight for laptops
  defaultTopHeightCm: number; // screen top height above desk surface
  viewingDistanceCm: number;
  hasElevation?: boolean;
  vesaSupport?: boolean;
}

export const POPULAR_USER_DEVICES: UserDeviceModel[] = [
  // 노트북 (GenRank 상위 + 국내 인기)
  {
    id: "macbook-air-13",
    name: "Apple 맥북 에어 M3 (13.6\")",
    brand: "Apple",
    kind: "laptop",
    inches: 13.6,
    weightKg: 1.24,
    defaultTopHeightCm: 21.5,
    viewingDistanceCm: 50,
  },
  {
    id: "macbook-pro-14",
    name: "Apple 맥북 프로 14",
    brand: "Apple",
    kind: "laptop",
    inches: 14.2,
    weightKg: 1.55,
    defaultTopHeightCm: 22.1,
    viewingDistanceCm: 52,
  },
  {
    id: "macbook-pro-16",
    name: "Apple 맥북 프로 16",
    brand: "Apple",
    kind: "laptop",
    inches: 16.2,
    weightKg: 2.14,
    defaultTopHeightCm: 24.8,
    viewingDistanceCm: 56,
  },
  {
    id: "lg-gram-14",
    name: "LG 그램 14",
    brand: "LG전자",
    kind: "laptop",
    inches: 14,
    weightKg: 1.12,
    defaultTopHeightCm: 21.4,
    viewingDistanceCm: 50,
  },
  {
    id: "lg-gram-16",
    name: "LG 그램 16",
    brand: "LG전자",
    kind: "laptop",
    inches: 16,
    weightKg: 1.19,
    defaultTopHeightCm: 24.2,
    viewingDistanceCm: 55,
  },
  {
    id: "galaxy-book4-15",
    name: "삼성 갤럭시북4 (15.6\")",
    brand: "삼성전자",
    kind: "laptop",
    inches: 15.6,
    weightKg: 1.55,
    defaultTopHeightCm: 23.4,
    viewingDistanceCm: 54,
  },
  {
    id: "lenovo-ideapad-slim3",
    name: "레노버 아이디어패드 슬림3 (15.6\")",
    brand: "레노버",
    kind: "laptop",
    inches: 15.6,
    weightKg: 1.62,
    defaultTopHeightCm: 23.6,
    viewingDistanceCm: 54,
  },

  // 모니터 (GenRank 상위 + 국내 인기)
  {
    id: "lg-27mr400",
    name: "LG전자 27MR400 (27\")",
    brand: "LG전자",
    kind: "monitor",
    inches: 27,
    weightKg: 3.5,
    defaultTopHeightCm: 45.4,
    viewingDistanceCm: 65,
    hasElevation: false,
    vesaSupport: true,
  },
  {
    id: "lg-27ms500",
    name: "LG전자 27MS500 (27\")",
    brand: "LG전자",
    kind: "monitor",
    inches: 27,
    weightKg: 3.6,
    defaultTopHeightCm: 45.5,
    viewingDistanceCm: 65,
    hasElevation: false,
    vesaSupport: true,
  },
  {
    id: "samsung-ls27hg310",
    name: "삼성 LS27HG310 (27\")",
    brand: "삼성전자",
    kind: "monitor",
    inches: 27,
    weightKg: 4.1,
    defaultTopHeightCm: 47.0,
    viewingDistanceCm: 65,
    hasElevation: true,
    vesaSupport: true,
  },
  {
    id: "msi-mp242",
    name: "MSI MP242L (24\")",
    brand: "MSI",
    kind: "monitor",
    inches: 24,
    weightKg: 3.1,
    defaultTopHeightCm: 41.2,
    viewingDistanceCm: 60,
    hasElevation: false,
    vesaSupport: true,
  },
  {
    id: "hansung-tfg32q10p",
    name: "한성 TFG32Q10P (32\")",
    brand: "한성컴퓨터",
    kind: "monitor",
    inches: 32,
    weightKg: 6.8,
    defaultTopHeightCm: 51.5,
    viewingDistanceCm: 75,
    hasElevation: true,
    vesaSupport: true,
  },
  {
    id: "asus-proart-pa279crv",
    name: "ASUS ProArt PA279CRV (27\")",
    brand: "ASUS",
    kind: "monitor",
    inches: 27,
    weightKg: 4.4,
    defaultTopHeightCm: 48.0,
    viewingDistanceCm: 65,
    hasElevation: true,
    vesaSupport: true,
  },
  {
    id: "dell-u2725qe",
    name: "Dell UltraSharp U2725QE (27\")",
    brand: "Dell",
    kind: "monitor",
    inches: 27,
    weightKg: 4.6,
    defaultTopHeightCm: 49.0,
    viewingDistanceCm: 65,
    hasElevation: true,
    vesaSupport: true,
  },
  {
    id: "apple-studio-display",
    name: "Apple Studio Display (27\")",
    brand: "Apple",
    kind: "monitor",
    inches: 27,
    weightKg: 6.3,
    defaultTopHeightCm: 47.8,
    viewingDistanceCm: 65,
    hasElevation: false,
    vesaSupport: false,
  },
  {
    id: "ultrawide-34",
    name: "34인치 울트라와이드 모니터 (표준)",
    brand: "기타",
    kind: "monitor",
    inches: 34,
    weightKg: 7.8,
    defaultTopHeightCm: 49.5,
    viewingDistanceCm: 75,
    hasElevation: true,
    vesaSupport: true,
  },
];

export function searchUserDevices(query: string, kindFilter?: "all" | "laptop" | "monitor"): UserDeviceModel[] {
  const q = query.trim().toLowerCase();
  return POPULAR_USER_DEVICES.filter((d) => {
    if (kindFilter && kindFilter !== "all" && d.kind !== kindFilter) return false;
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.brand.toLowerCase().includes(q) ||
      String(d.inches).includes(q)
    );
  });
}
