import { findEntityStats, getGenRankData, getQuestionBySlug } from "./genrank-data";

export type ProductCategory = "monitor-arm" | "monitor-riser" | "book-stand" | "monitor" | "chair";

export interface CuratedProduct {
  slug: string;
  name: string;
  brand: string;
  category: ProductCategory;
  categoryLabel: string;
  questionSlug: string;
  genrankEntitySlug: string;
  priceKrw: number;
  maxLiftCm: number; // effective vertical lift added above default desk posture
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
}

export const CURATED_PRODUCTS: CuratedProduct[] = [
  // === 모니터암 (office-desk-best-general-3) ===
  {
    slug: "nb-f80",
    name: "NB F80",
    brand: "노스바유",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    questionSlug: "office-desk-best-general-3",
    genrankEntitySlug: "nb-f80",
    priceKrw: 29000,
    maxLiftCm: 26,
    minLoadKg: 2,
    maxLoadKg: 9,
    supportedInches: [17, 30],
    springType: "가스스프링",
    warrantyYears: 1,
    deskClampRangeMm: [10, 90],
    durabilityNote: "24~27인치(4~5kg)에 가성비 최고. 32인치 이상 무거운 모니터는 75% 한계를 넘어 처짐 위험.",
    ergonomicsNote: "중심 높이 최대 약 41cm까지 올려 27인치 이하 모니터 눈높이 확보에 충분.",
    searchQuery: "NB F80 모니터암",
  },
  {
    slug: "camelmount-ca1",
    name: "카멜마운트 CA1",
    brand: "카멜마운트",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    questionSlug: "office-desk-best-general-3",
    genrankEntitySlug: "카멜마운트-ca1",
    priceKrw: 39000,
    maxLiftCm: 26,
    minLoadKg: 2,
    maxLoadKg: 9,
    supportedInches: [17, 32],
    springType: "가스스프링",
    warrantyYears: 2,
    deskClampRangeMm: [10, 85],
    durabilityNote: "국내 AS 2년. 27인치(약 4.8kg) 기준 내하중 53%로 여유 있게 오래 사용 가능.",
    ergonomicsNote: "높이 조절 범위가 넓고 틸트 장력 조절이 쉬워 사무용 27인치와 궁합이 좋음.",
    searchQuery: "카멜마운트 CA1 모니터암",
  },
  {
    slug: "camelmount-pma2x",
    name: "카멜마운트 PMA2X",
    brand: "카멜마운트",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    questionSlug: "office-desk-best-general-3",
    genrankEntitySlug: "카멜마운트-pma2x",
    priceKrw: 89000,
    maxLiftCm: 32,
    minLoadKg: 2,
    maxLoadKg: 15,
    supportedInches: [17, 38],
    springType: "고하중 가스스프링",
    warrantyYears: 2,
    deskClampRangeMm: [10, 80],
    durabilityNote: "최대 15kg 고하중. 32인치(7.2kg)를 걸어도 48% 여유율로 오래 써도 고개 숙임 없음.",
    ergonomicsNote: "폴 높이 + 암 확장으로 키가 크거나 낮은 책상(68~72cm)에서도 눈높이 확보 유리.",
    searchQuery: "카멜마운트 PMA2X 고중량 모니터암",
  },
  {
    slug: "lunalab-heavy",
    name: "루나랩 헤비 모니터암",
    brand: "루나랩",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    questionSlug: "office-desk-best-general-3",
    genrankEntitySlug: "루나랩-헤비-모니터암",
    priceKrw: 99000,
    maxLiftCm: 30,
    minLoadKg: 2,
    maxLoadKg: 15,
    supportedInches: [24, 49],
    springType: "고하중 기계식 스프링",
    warrantyYears: 2,
    deskClampRangeMm: [10, 85],
    durabilityNote: "32~49인치 대형 모니터용. 32인치 장착 시 내하중 48%로 장기 내구성 우수.",
    ergonomicsNote: "무거운 대형 모니터도 상단 눈높이까지 안정적으로 고정.",
    searchQuery: "루나랩 헤비 모니터암",
  },
  {
    slug: "lunalab-standard",
    name: "루나랩 스탠다드",
    brand: "루나랩",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    questionSlug: "office-desk-best-general-3",
    genrankEntitySlug: "루나랩-스탠다드",
    priceKrw: 54000,
    maxLiftCm: 27,
    minLoadKg: 2,
    maxLoadKg: 9,
    supportedInches: [17, 32],
    springType: "기계식 스프링",
    warrantyYears: 2,
    deskClampRangeMm: [10, 85],
    durabilityNote: "가스 누출 없는 기계식 스프링 구조. 27인치 이하에서 오래 쓰기 좋은 중급형.",
    ergonomicsNote: "상단 클램프 설치 지원으로 벽에 붙은 책상에서도 설치가 편함.",
    searchQuery: "루나랩 스탠다드 모니터암",
  },
  {
    slug: "ergotron-lx",
    name: "에르고트론 LX",
    brand: "에르고트론",
    category: "monitor-arm",
    categoryLabel: "모니터암",
    questionSlug: "office-desk-best-general-3",
    genrankEntitySlug: "어고트론-trace-및-어고트론-lx",
    priceKrw: 185000,
    maxLiftCm: 33,
    minLoadKg: 3.2,
    maxLoadKg: 11.3,
    supportedInches: [24, 34],
    springType: "CF 특허 기계식 스프링",
    warrantyYears: 10,
    deskClampRangeMm: [10, 60],
    durabilityNote: "10년 보증·10,000회 테스트. 초기 비용은 높지만 10년 쓰면 연 1.8만 원으로 내구 최강.",
    ergonomicsNote: "33cm 수직 이동 범위로 앉은키가 큰 사용자도 눈높이 0° 맞춤에 여유.",
    searchQuery: "에르고트론 LX 모니터암",
  },

  // === 모니터 받침대 (desk-accessories-offer-value-money-ko) ===
  {
    slug: "ikea-sigfinn",
    name: "이케아 SIGFINN 모니터 받침대",
    brand: "이케아",
    category: "monitor-riser",
    categoryLabel: "모니터 받침대",
    questionSlug: "desk-accessories-offer-value-money-ko",
    genrankEntitySlug: "sigfinn",
    priceKrw: 29900,
    maxLiftCm: 8,
    minLoadKg: 0.5,
    maxLoadKg: 10,
    supportedInches: [14, 27],
    springType: "고정형 대나무 원목",
    warrantyYears: 1,
    durabilityNote: "최대 10kg 지지. 24~27인치 모니터·노트북에 안정적이며 클램프 설치가 안 되는 책상에 유리.",
    ergonomicsNote: "고정 +8cm 상승. 27인치 기본 스탠드 보강용으로 좋지만, +15cm 이상 필요한 14인치 노트북엔 부족할 수 있음.",
    searchQuery: "이케아 SIGFINN 모니터 받침대",
  },
  {
    slug: "ikea-elloven",
    name: "이케아 ELLOVEN 모니터 받침대",
    brand: "이케아",
    category: "monitor-riser",
    categoryLabel: "모니터 받침대",
    questionSlug: "desk-accessories-offer-value-money-ko",
    genrankEntitySlug: "이케아",
    priceKrw: 39900,
    maxLiftCm: 10,
    minLoadKg: 0.5,
    maxLoadKg: 20,
    supportedInches: [14, 32],
    springType: "스틸 프레임 + 수납 서랍",
    warrantyYears: 1,
    durabilityNote: "최대 20kg 고하중 스틸 구조. 32인치 무거운 모니터도 처짐 없이 오래 사용 가능.",
    ergonomicsNote: "+10cm 상승 + 하단 키보드 수납. 벽에 붙은 책상이나 유리 상판 등 모니터암 설치가 불가한 환경에 최적.",
    searchQuery: "이케아 ELLOVEN 모니터 받침대",
  },
  {
    slug: "daiso-monitor-riser",
    name: "다이소 모니터 받침대",
    brand: "다이소",
    category: "monitor-riser",
    categoryLabel: "모니터 받침대",
    questionSlug: "desk-accessories-offer-value-money-ko",
    genrankEntitySlug: "다이소",
    priceKrw: 5000,
    maxLiftCm: 8,
    minLoadKg: 0.5,
    maxLoadKg: 10,
    supportedInches: [14, 27],
    springType: "고정형 경량 스탠드",
    warrantyYears: 1,
    durabilityNote: "5천 원대 압도적 가성비 입문용. 단, 32인치 이상 무거운 모니터는 휨·하중 초과 주의.",
    ergonomicsNote: "+8cm 고정 상승으로 24~27인치 가성비 모니터의 기본 높이를 부담 없이 보강.",
    searchQuery: "다이소 모니터 받침대",
  },

  // === 독서대 / 노트북 겸용 거치대 (office-desk-best-general-2) ===
  {
    slug: "norit-pr01a",
    name: "노르잇 투명독서대 PR01A",
    brand: "노르잇",
    category: "book-stand",
    categoryLabel: "독서대",
    questionSlug: "office-desk-best-general-2",
    genrankEntitySlug: "노르잇-pr01a",
    priceKrw: 42000,
    maxLiftCm: 19,
    minLoadKg: 0.2,
    maxLoadKg: 5,
    supportedInches: [11, 16],
    springType: "2단 알루미늄 힌지",
    warrantyYears: 1,
    durabilityNote: "알루미늄 기둥 + 최대 5kg 지지. 14~16인치 노트북·두꺼운 전공서적 겸용 가능.",
    ergonomicsNote: "높이 최대 19cm 상승 + 각도 0~180° 자유 조절로 노트북 목 각도를 15° 이상 펴줌.",
    searchQuery: "노르잇 PR01A 높이조절 독서대",
  },
  {
    slug: "wiz-lumi60",
    name: "위즈독서대 루미60 2단",
    brand: "위즈독서대",
    category: "book-stand",
    categoryLabel: "독서대",
    questionSlug: "office-desk-best-general-2",
    genrankEntitySlug: "위즈독서대-루미60-2단",
    priceKrw: 49000,
    maxLiftCm: 22,
    minLoadKg: 0.2,
    maxLoadKg: 6,
    supportedInches: [13, 17],
    springType: "2단 원목/스틸 지지대",
    warrantyYears: 1,
    durabilityNote: "하단 수납 + 2단 구조로 흔들림이 적고 두꺼운 책·태블릿·노트북 모두 안정적.",
    ergonomicsNote: "2단 높낮이 조절로 책상 위 22cm까지 올려 장시간 공부 시 거북목 부담을 크게 줄임.",
    searchQuery: "위즈독서대 루미60 2단",
  },
  {
    slug: "alpha-103",
    name: "알파 103 독서대",
    brand: "알파",
    category: "book-stand",
    categoryLabel: "독서대",
    questionSlug: "office-desk-best-general-2",
    genrankEntitySlug: "알파-103-독서대",
    priceKrw: 18000,
    maxLiftCm: 8,
    minLoadKg: 0.1,
    maxLoadKg: 3,
    supportedInches: [11, 14],
    springType: "단일 각도 홈",
    warrantyYears: 1,
    durabilityNote: "가성비는 좋지만 1단 고정형이라 높이 상승 폭이 8cm에 불과함.",
    ergonomicsNote: "각도는 세워지지만 눈높이까지 올라오지 않아 키가 큰 사용자는 여전히 목이 15° 이상 숙여짐.",
    searchQuery: "알파 103 독서대",
  },
  {
    slug: "komli-foldable",
    name: "코믈리 높이조절 접이식 독서대",
    brand: "코믈리",
    category: "book-stand",
    categoryLabel: "독서대",
    questionSlug: "office-desk-best-general-2",
    genrankEntitySlug: "코믈리-다용도-높이-조절-접이식",
    priceKrw: 24000,
    maxLiftCm: 17,
    minLoadKg: 0.2,
    maxLoadKg: 4,
    supportedInches: [11, 16],
    springType: "접이식 힌지",
    warrantyYears: 1,
    durabilityNote: "가성비 높이조절형. 잦은 접이 사용 시 힌지 장력 점검 필요.",
    ergonomicsNote: "책상 위 17cm 상승으로 14~16인치 노트북 거치 시 시선 각도를 크게 개선.",
    searchQuery: "코믈리 높이조절 접이식 독서대",
  },

  // === 사무용 / 작업용 모니터 (electronics-tvs-best-general-3 & electronics-tvs-best-general) ===
  {
    slug: "lg-27mr400",
    name: "LG전자 27MR400",
    brand: "LG전자",
    category: "monitor",
    categoryLabel: "사무용 모니터",
    questionSlug: "electronics-tvs-best-general-3",
    genrankEntitySlug: "lg전자-27mr400",
    priceKrw: 159000,
    maxLiftCm: 0,
    supportedInches: [27, 27],
    hasElevation: false,
    warrantyYears: 1,
    durabilityNote: "VESA 100×100 지원(패널 약 3.5kg). 가성비 모니터암(3만 원)과 조합 시 총 19만 원대.",
    ergonomicsNote: "기본 스탠드 높이조절(엘리베이션) 불가! 그대로 쓰면 72cm 책상에서 목이 숙여지므로 모니터암 병행 추천.",
    searchQuery: "LG전자 27MR400",
  },
  {
    slug: "hansung-tfg32q10p",
    name: "한성 TFG32Q10P",
    brand: "한성컴퓨터",
    category: "monitor",
    categoryLabel: "사무용 모니터",
    questionSlug: "electronics-tvs-best-general-3",
    genrankEntitySlug: "한성-tfg32q10p",
    priceKrw: 249000,
    maxLiftCm: 11,
    supportedInches: [32, 32],
    hasElevation: true,
    warrantyYears: 1,
    durabilityNote: "32인치(약 6.8kg). 추후 암 장착 시 일반 암보다 15kg급 고하중 암이 안전.",
    ergonomicsNote: "멀티스탠드(엘리베이션·피벗) 기본 포함으로 별도 암 없이도 눈높이 확보 가능.",
    searchQuery: "한성 TFG32Q10P",
  },
  {
    slug: "samsung-ls27hg310",
    name: "삼성 LS27HG310",
    brand: "삼성전자",
    category: "monitor",
    categoryLabel: "사무용 모니터",
    questionSlug: "electronics-tvs-best-general-3",
    genrankEntitySlug: "삼성-ls27hg310",
    priceKrw: 199000,
    maxLiftCm: 12,
    supportedInches: [27, 27],
    hasElevation: true,
    warrantyYears: 1,
    durabilityNote: "삼성 AS 1년 + 엘리베이션 스탠드 기본 탑재. 추가 지출 없이 바로 높이 조절 가능.",
    ergonomicsNote: "기본 스탠드로 약 12cm 높이 조절 지원해 일반 체형에서 목 꺾임을 크게 줄임.",
    searchQuery: "삼성 LS27HG310",
  },
  {
    slug: "asus-proart-pa279crv",
    name: "ASUS ProArt PA279CRV",
    brand: "ASUS",
    category: "monitor",
    categoryLabel: "작업용 모니터",
    questionSlug: "electronics-tvs-best-general",
    genrankEntitySlug: "asus-proart-pa279crv-2",
    priceKrw: 549000,
    maxLiftCm: 13,
    supportedInches: [27, 27],
    hasElevation: true,
    warrantyYears: 3,
    durabilityNote: "3년 무상 보증 + 96W USB-C PD 충전 내장으로 노트북 연결 시 케이블과 거치 부담 감소.",
    ergonomicsNote: "높이 조절 13cm·피벗·스위블 기본 지원. 별도 모니터암 없이도 작업용 눈높이 확보.",
    searchQuery: "ASUS ProArt PA279CRV",
  },
  {
    slug: "dell-u2725qe",
    name: "Dell UltraSharp U2725QE",
    brand: "Dell",
    category: "monitor",
    categoryLabel: "작업용 모니터",
    questionSlug: "electronics-tvs-best-general",
    genrankEntitySlug: "dell-ultrasharp-u2725qe",
    priceKrw: 790000,
    maxLiftCm: 15,
    supportedInches: [27, 27],
    hasElevation: true,
    warrantyYears: 3,
    durabilityNote: "3년 고급 교환 서비스 보증. 장시간 작업 기준 내구성과 사후지원 최상위.",
    ergonomicsNote: "15cm 엘리베이션 스탠드 기본 탑재로 대부분 책상 높이에서 0°~5° 시선 유지 가능.",
    searchQuery: "Dell UltraSharp U2725QE",
  },

  // === 사무용 의자 (home-furniture-best-office-chair) ===
  {
    slug: "sidiz-t50",
    name: "시디즈 T50",
    brand: "시디즈",
    category: "chair",
    categoryLabel: "사무용 의자",
    questionSlug: "home-furniture-best-office-chair",
    genrankEntitySlug: "sidiz-t50",
    priceKrw: 389000,
    maxLiftCm: 10,
    warrantyYears: 5,
    durabilityNote: "국내 대표 장기 사용 의자(주요 부품 최대 5년 보증·부품 개별 교체 가능).",
    ergonomicsNote: "좌판 높이·깊이 + 헤드레스트 조절로 책상 높이(70~76cm)에 맞춰 팔꿈치와 눈높이 동시 정렬.",
    searchQuery: "시디즈 T50 사무용 의자",
  },
  {
    slug: "sidiz-t20",
    name: "시디즈 T20 탭플러스",
    brand: "시디즈",
    category: "chair",
    categoryLabel: "사무용 의자",
    questionSlug: "home-furniture-best-office-chair",
    genrankEntitySlug: "시디즈-t20-탭플러스",
    priceKrw: 219000,
    maxLiftCm: 8,
    warrantyYears: 3,
    durabilityNote: "20만 원대 가성비 + 국내 AS. 입문용 오래 쓰는 의자로 균형이 좋음.",
    ergonomicsNote: "팔걸이 높이와 좌판 높이 조절로 72cm 표준 책상에서 어깨 들림 방지.",
    searchQuery: "시디즈 T20 탭플러스",
  },
  {
    slug: "herman-miller-aeron",
    name: "허먼밀러 에어론",
    brand: "허먼밀러",
    category: "chair",
    categoryLabel: "사무용 의자",
    questionSlug: "home-furniture-best-office-chair",
    genrankEntitySlug: "허먼밀러-에어론",
    priceKrw: 2150000,
    maxLiftCm: 12,
    warrantyYears: 12,
    durabilityNote: "12년 공식 보증. 초기 가격은 높지만 10년 이상 매일 앉는 기준 내구 최강.",
    ergonomicsNote: "체형별 사이즈(A/B/C) 선택 + 포워드 틸트로 모니터 볼 때 상체 쏠림을 줄임. 단, 헤드레스트 별매.",
    searchQuery: "허먼밀러 에어론",
  },
];

export function getProductBySlug(slug: string): CuratedProduct | undefined {
  return CURATED_PRODUCTS.find((p) => p.slug === slug);
}

export function getZeroMentionHighlights() {
  const data = getGenRankData();
  const bySlug = new Map(data.questions.map((q) => [q.slug, q]));
  const armQ = bySlug.get("office-desk-best-general-3");
  const laptopQ = bySlug.get("electronics-computers-best-general");
  const proMonQ = bySlug.get("electronics-tvs-best-general");
  const zeroDeskAnswers =
    (armQ?.stats.totalAnswers ?? 0) +
    (laptopQ?.stats.totalAnswers ?? 0) +
    (proMonQ?.stats.totalAnswers ?? 0);
  const zeroDeskCount =
    (armQ?.stats.mentionsDeskHeight ?? 0) +
    (laptopQ?.stats.mentionsDeskHeight ?? 0) +
    (proMonQ?.stats.mentionsDeskHeight ?? 0);

  return {
    zeroDeskAnswers,
    zeroDeskCount,
    armTotal: armQ?.stats.totalAnswers ?? 0,
    armDesk: armQ?.stats.mentionsDeskHeight ?? 0,
    laptopTotal: laptopQ?.stats.totalAnswers ?? 0,
    laptopEye: laptopQ?.stats.mentionsEyeLevel ?? 0,
    laptopDesk: laptopQ?.stats.mentionsDeskHeight ?? 0,
    proMonTotal: proMonQ?.stats.totalAnswers ?? 0,
    proMonDesk: proMonQ?.stats.mentionsDeskHeight ?? 0,
  };
}

export interface DataDiscoveryHighlight {
  id: string;
  tag: string;
  headline: string;
  metric: string;
  summary: string;
  quoteModel: string | null;
  quoteExcerpt: string | null;
  primaryLinkLabel: string;
  primaryLinkUrl: string;
  secondaryLinkLabel: string;
  secondaryLinkUrl: string;
  measuredWeek: string;
}

export interface BlindSpotCategoryRow {
  slug: string;
  label: string;
  totalAnswers: number;
  eyeLevelCount: number;
  eyeLevelPct: number;
  deskHeightCount: number;
  deskHeightPct: number;
  genrankQuestionUrl: string;
  latestWeek: string;
  quoteModel: string | null;
  quoteExcerpt: string | null;
}

export interface GenRankBlindSpotReport {
  latestWeek: string;
  weeksCount: number;
  totalAnswers: number;
  deskHeightMentioned: number;
  deskHeightOmitted: number;
  deskHeightOmissionPct: number;
  eyeLevelMentioned: number;
  eyeLevelPct: number;
  zeroDeskSubsetAnswers: number;
  zeroDeskSubsetMentions: number;
  categories: BlindSpotCategoryRow[];
}

export function getGenRankBlindSpotReport(): GenRankBlindSpotReport {
  const data = getGenRankData();
  const bySlug = new Map(data.questions.map((q) => [q.slug, q]));

  const specs: Array<{ slug: string; label: string }> = [
    { slug: "office-desk-best-general-2", label: "공부용 독서대" },
    { slug: "office-desk-best-general-3", label: "모니터암" },
    { slug: "electronics-tvs-best-general-3", label: "사무용 모니터" },
    { slug: "home-furniture-best-office-chair", label: "허리 사무용 의자" },
    { slug: "electronics-tvs-best-general", label: "디자인 작업용 모니터" },
    { slug: "electronics-computers-best-general", label: "대학생 노트북" },
  ];

  const categories: BlindSpotCategoryRow[] = specs.map(({ slug, label }) => {
    const q = bySlug.get(slug);
    const total = q?.stats.totalAnswers ?? 0;
    const eye = q?.stats.mentionsEyeLevel ?? 0;
    const desk = q?.stats.mentionsDeskHeight ?? 0;
    const quote = q?.latestResponses[0] ?? null;
    return {
      slug,
      label,
      totalAnswers: total,
      eyeLevelCount: eye,
      eyeLevelPct: total > 0 ? Math.round((eye / total) * 100) : 0,
      deskHeightCount: desk,
      deskHeightPct: total > 0 ? Math.round((desk / total) * 100) : 0,
      genrankQuestionUrl: q?.genrankQuestionUrl ?? `https://www.genrank.com/ko-kr/q/${slug}`,
      latestWeek: q?.latestWeek || data.latestWeek,
      quoteModel: quote?.modelName ?? null,
      quoteExcerpt: quote?.excerpt ?? null,
    };
  });

  const totalAnswers = data.summary.totalAnswers;
  const deskHeightMentioned = data.summary.mentionsDeskHeight;
  const deskHeightOmitted = Math.max(0, totalAnswers - deskHeightMentioned);
  const deskHeightOmissionPct = totalAnswers > 0 ? Math.round((deskHeightOmitted / totalAnswers) * 100) : 0;
  const eyeLevelMentioned = data.summary.mentionsEyeLevel;
  const eyeLevelPct = totalAnswers > 0 ? Math.round((eyeLevelMentioned / totalAnswers) * 100) : 0;

  const zeroSubset = getZeroMentionHighlights();

  return {
    latestWeek: data.latestWeek,
    weeksCount: data.weeks.length,
    totalAnswers,
    deskHeightMentioned,
    deskHeightOmitted,
    deskHeightOmissionPct,
    eyeLevelMentioned,
    eyeLevelPct,
    zeroDeskSubsetAnswers: zeroSubset.zeroDeskAnswers,
    zeroDeskSubsetMentions: zeroSubset.zeroDeskCount,
    categories,
  };
}

export function getDataDiscoveries(): DataDiscoveryHighlight[] {
  const data = getGenRankData();
  const matrix = getCrossCompatibilityReport();
  const bySlug = new Map(data.questions.map((q) => [q.slug, q]));

  const armQ = bySlug.get("office-desk-best-general-3");
  const bookQ = bySlug.get("office-desk-best-general-2");
  const proMonQ = bySlug.get("electronics-tvs-best-general");
  const chairQ = bySlug.get("home-furniture-best-office-chair");
  const laptopQ = bySlug.get("electronics-computers-best-general");

  const studioRow = matrix.rows[0];
  const hansungRow = matrix.rows[1];

  const bookEyePct = bookQ
    ? Math.round((bookQ.stats.mentionsEyeLevel / Math.max(1, bookQ.stats.totalAnswers)) * 100)
    : 0;
  const laptopEyePct = laptopQ
    ? Math.round((laptopQ.stats.mentionsEyeLevel / Math.max(1, laptopQ.stats.totalAnswers)) * 100)
    : 0;
  const armDeskCount = armQ?.stats.mentionsDeskHeight ?? 0;
  const armTotal = armQ?.stats.totalAnswers ?? 0;
  const laptopTotal = laptopQ?.stats.totalAnswers ?? 0;
  const laptopEyeCount = laptopQ?.stats.mentionsEyeLevel ?? 0;
  const bookEyeCount = bookQ?.stats.mentionsEyeLevel ?? 0;
  const bookTotal = bookQ?.stats.totalAnswers ?? 0;

  const studioQuote =
    proMonQ?.latestResponses.find((r) =>
      r.topEntities.some((e) => e.toLowerCase().includes("studio display")),
    ) ?? proMonQ?.latestResponses[0];

  const chairQuote =
    chairQ?.latestResponses.find((r) => r.topEntities.some((e) => e.includes("에어론"))) ??
    chairQ?.latestResponses[0];

  const laptopQuote = laptopQ?.latestResponses[0];

  const priceMultiple = Math.round(matrix.chairParadox.chairPriceKrw / Math.max(1, matrix.chairParadox.armPriceKrw));

  return [
    {
      id: "compat-trap",
      tag: "교차 제원 함정",
      headline: `AI 1~3위 모니터 × 1~4위 모니터암, ${matrix.totalPairs}조합 중 ${matrix.riskPairs}개(${matrix.riskPct}%) 장착 불가·처짐`,
      metric: `${matrix.riskPct}% 위험`,
      summary: `작업용 상위 ${studioRow?.monitorName ?? "Apple Studio Display"}(${studioRow?.genrankMentions ?? 0}회)는 기본 VESA 미지원으로 모니터암 장착이 불가능하고, 사무용 1위 ${hansungRow?.monitorName ?? "한성 TFG32Q10P"}(${hansungRow?.genrankMentions ?? 0}회·32")를 인기 2위 NB F80(최대 30")에 걸면 크기 초과·내하중 76% 처짐 위험이 발생합니다.`,
      quoteModel: studioQuote?.modelName ?? null,
      quoteExcerpt: studioQuote?.excerpt ?? null,
      primaryLinkLabel: `작업용 모니터 GenRank 원문 (${proMonQ?.stats.totalAnswers ?? 0}편) ↗`,
      primaryLinkUrl: proMonQ?.genrankQuestionUrl ?? "https://www.genrank.com/ko-kr/q/electronics-tvs-best-general",
      secondaryLinkLabel: `모니터암 GenRank 원문 (${armTotal}편) ↗`,
      secondaryLinkUrl: armQ?.genrankQuestionUrl ?? "https://www.genrank.com/ko-kr/q/office-desk-best-general-3",
      measuredWeek: data.latestWeek,
    },
    {
      id: "chair-paradox",
      tag: `${priceMultiple}배 가격 역설`,
      headline: `215만 원 1위 의자는 목 하중 0kg 개선, 3.9만 원 모니터암은 생수 7병(-13.6kg) 덜어냄`,
      metric: "0kg vs -13.6kg",
      summary: `AI가 허리 의자 1위로 ${matrix.chairParadox.chairMentions}회 권한 ${matrix.chairParadox.chairName}(215만 원)은 화면 높이를 0cm도 올리지 못해 목 각도 개선이 0kg입니다. 반면 ${priceMultiple}분의 1 가격인 ${matrix.chairParadox.armName}(3.9만 원)은 30° 숙인 목을 5°까지 펴 경추 하중 13.6kg을 줄입니다.`,
      quoteModel: chairQuote?.modelName ?? null,
      quoteExcerpt: chairQuote?.excerpt ?? null,
      primaryLinkLabel: `${matrix.chairParadox.chairName} GenRank 브랜드 (${matrix.chairParadox.chairMentions}회) ↗`,
      primaryLinkUrl: matrix.chairParadox.chairEntityUrl,
      secondaryLinkLabel: `${matrix.chairParadox.armName} GenRank 브랜드 ↗`,
      secondaryLinkUrl: matrix.chairParadox.armEntityUrl,
      measuredWeek: data.latestWeek,
    },
    {
      id: "category-amnesia",
      tag: "AI 망각률 대조",
      headline: `독서대에선 눈높이 ${bookEyePct}% 말한 AI, 정작 목 꺾이는 노트북엔 ${laptopEyePct}%(${laptopEyeCount}/${laptopTotal}편)`,
      metric: `${bookEyePct}% → ${laptopEyePct}%`,
      summary: `독서대 답변 ${bookTotal}편 중 ${bookEyeCount}편(${bookEyePct}%)은 눈높이·거북목을 강조했지만, 표준 72cm 책상에서 목이 평균 35~40°(생수 10병) 꺾이는 대학생 노트북 답변 ${laptopTotal}편 중 눈높이 언급은 ${laptopEyeCount}편이었습니다. 모니터암 ${armTotal}편 중 책상 높이 언급도 ${armDeskCount}편입니다.`,
      quoteModel: laptopQuote?.modelName ?? null,
      quoteExcerpt: laptopQuote?.excerpt ?? null,
      primaryLinkLabel: `대학생 노트북 GenRank 원문 (${laptopTotal}편) ↗`,
      primaryLinkUrl: laptopQ?.genrankQuestionUrl ?? "https://www.genrank.com/ko-kr/q/electronics-computers-best-general",
      secondaryLinkLabel: `독서대 GenRank 원문 (${bookTotal}편) ↗`,
      secondaryLinkUrl: bookQ?.genrankQuestionUrl ?? "https://www.genrank.com/ko-kr/q/office-desk-best-general-2",
      measuredWeek: data.latestWeek,
    },
  ];
}

export type CompatibilityVerdict = "incompatible" | "caution" | "ok";

export interface CrossCompatibilityCell {
  armSlug: string;
  armName: string;
  verdict: CompatibilityVerdict;
  reason: string;
}

export interface CrossCompatibilityRow {
  monitorName: string;
  monitorSpec: string;
  questionSlug: string;
  genrankMentions: number;
  genrankEntityUrl: string;
  genrankQuestionUrl: string;
  hasElevation: boolean;
  vesaSupported: boolean;
  cells: CrossCompatibilityCell[];
}

export interface CrossCompatibilityReport {
  latestWeek: string;
  weeksCount: number;
  totalPairs: number;
  riskPairs: number;
  incompatiblePairs: number;
  cautionPairs: number;
  riskPct: number;
  arms: Array<{
    slug: string;
    name: string;
    maxInches: number;
    maxLoadKg: number;
    mentions: number;
    genrankEntityUrl: string;
  }>;
  rows: CrossCompatibilityRow[];
  chairParadox: {
    chairName: string;
    chairMentions: number;
    chairPriceKrw: number;
    chairEntityUrl: string;
    armName: string;
    armMentions: number;
    armPriceKrw: number;
    armEntityUrl: string;
  };
}

export function getCrossCompatibilityReport(): CrossCompatibilityReport {
  const data = getGenRankData();

  const armSpecs = [
    { slug: "camelmount-pma2x", name: "카멜마운트 PMA2X", entityMatch: "카멜마운트-pma2x", maxInches: 38, minLoadKg: 2, maxLoadKg: 15 },
    { slug: "nb-f80", name: "NB F80", entityMatch: "nb-f80", maxInches: 30, minLoadKg: 2, maxLoadKg: 9 },
    { slug: "camelmount-ca1", name: "카멜마운트 CA1", entityMatch: "카멜마운트-ca1", maxInches: 32, minLoadKg: 2, maxLoadKg: 9 },
    { slug: "ergotron-lx", name: "에르고트론 LX", entityMatch: "어고트론", maxInches: 34, minLoadKg: 3.2, maxLoadKg: 11.3 },
  ];

  const arms = armSpecs.map((a) => {
    const ent = findEntityStats("office-desk-best-general-3", a.entityMatch);
    return {
      slug: a.slug,
      name: a.name,
      maxInches: a.maxInches,
      maxLoadKg: a.maxLoadKg,
      minLoadKg: a.minLoadKg,
      mentions: ent?.mentions ?? 0,
      genrankEntityUrl: ent?.slug
        ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(ent.slug)}`
        : "https://www.genrank.com/ko-kr/q/office-desk-best-general-3",
    };
  });

  const monitorSpecs = [
    {
      name: "Apple Studio Display",
      questionSlug: "electronics-tvs-best-general",
      entityMatch: "apple-studio-display",
      inches: 27,
      panelWeightKg: 6.3,
      hasElevation: false,
      vesaSupported: false,
      specLabel: "27\" · 기본 VESA 미지원",
    },
    {
      name: "한성 TFG32Q10P",
      questionSlug: "electronics-tvs-best-general-3",
      entityMatch: "한성-tfg32q10p",
      inches: 32,
      panelWeightKg: 6.8,
      hasElevation: true,
      vesaSupported: true,
      specLabel: "32\" · 6.8kg",
    },
    {
      name: "LG전자 27MR400",
      questionSlug: "electronics-tvs-best-general-3",
      entityMatch: "lg전자-27mr400",
      inches: 27,
      panelWeightKg: 3.5,
      hasElevation: false,
      vesaSupported: true,
      specLabel: "27\" · 3.5kg · 고정형",
    },
    {
      name: "ASUS ProArt PA279CRV",
      questionSlug: "electronics-tvs-best-general",
      entityMatch: "asus-proart-pa279crv",
      inches: 27,
      panelWeightKg: 4.1,
      hasElevation: true,
      vesaSupported: true,
      specLabel: "27\" · 4.1kg",
    },
    {
      name: "Dell UltraSharp U2725QE",
      questionSlug: "electronics-tvs-best-general",
      entityMatch: "dell-ultrasharp-u2725qe",
      inches: 27,
      panelWeightKg: 4.5,
      hasElevation: true,
      vesaSupported: true,
      specLabel: "27\" · 4.5kg",
    },
  ];

  let totalPairs = 0;
  let incompatiblePairs = 0;
  let cautionPairs = 0;

  const rows: CrossCompatibilityRow[] = monitorSpecs.map((m) => {
    const ent = findEntityStats(m.questionSlug, m.entityMatch);
    const q = getQuestionBySlug(m.questionSlug);

    const cells: CrossCompatibilityCell[] = arms.map((arm) => {
      totalPairs++;
      if (!m.vesaSupported) {
        incompatiblePairs++;
        return {
          armSlug: arm.slug,
          armName: arm.name,
          verdict: "incompatible",
          reason: "VESA 미지원",
        };
      }
      const loadRatio = m.panelWeightKg / arm.maxLoadKg;
      if (m.inches > arm.maxInches) {
        incompatiblePairs++;
        return {
          armSlug: arm.slug,
          armName: arm.name,
          verdict: "incompatible",
          reason: `크기 초과(${Math.round(loadRatio * 100)}%)`,
        };
      }
      if (loadRatio > 0.75) {
        cautionPairs++;
        return {
          armSlug: arm.slug,
          armName: arm.name,
          verdict: "caution",
          reason: `처짐 주의(${Math.round(loadRatio * 100)}%)`,
        };
      }
      return {
        armSlug: arm.slug,
        armName: arm.name,
        verdict: "ok",
        reason: `여유 ${Math.round(loadRatio * 100)}%`,
      };
    });

    return {
      monitorName: m.name,
      monitorSpec: m.specLabel,
      questionSlug: m.questionSlug,
      genrankMentions: ent?.mentions ?? 0,
      genrankEntityUrl: ent?.slug
        ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(ent.slug)}`
        : q?.genrankQuestionUrl ?? `https://www.genrank.com/ko-kr/q/${m.questionSlug}`,
      genrankQuestionUrl: q?.genrankQuestionUrl ?? `https://www.genrank.com/ko-kr/q/${m.questionSlug}`,
      hasElevation: m.hasElevation,
      vesaSupported: m.vesaSupported,
      cells,
    };
  });

  const riskPairs = incompatiblePairs + cautionPairs;
  const chairEnt = findEntityStats("home-furniture-best-office-chair", "허먼밀러-에어론");
  const armEnt = findEntityStats("office-desk-best-general-3", "카멜마운트-ca1");

  return {
    latestWeek: data.latestWeek,
    weeksCount: data.weeks.length,
    totalPairs,
    riskPairs,
    incompatiblePairs,
    cautionPairs,
    riskPct: Math.round((riskPairs / Math.max(1, totalPairs)) * 100),
    arms: arms.map(({ minLoadKg: _min, ...rest }) => rest),
    rows,
    chairParadox: {
      chairName: "허먼밀러 에어론",
      chairMentions: chairEnt?.mentions ?? 0,
      chairPriceKrw: 2150000,
      chairEntityUrl: chairEnt?.slug
        ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(chairEnt.slug)}`
        : "https://www.genrank.com/ko-kr/q/home-furniture-best-office-chair",
      armName: "카멜마운트 CA1",
      armMentions: armEnt?.mentions ?? 0,
      armPriceKrw: 39000,
      armEntityUrl: armEnt?.slug
        ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(armEnt.slug)}`
        : "https://www.genrank.com/ko-kr/q/office-desk-best-general-3",
    },
  };
}

export function getProductsWithGenRank(category?: ProductCategory) {
  const data = getGenRankData();
  const specMap = new Map(CURATED_PRODUCTS.map((p) => [`${p.questionSlug}::${p.genrankEntitySlug}`, p]));

  const questionCategories: Array<{ slug: string; category: ProductCategory; label: string }> = [
    { slug: "office-desk-best-general-3", category: "monitor-arm", label: "모니터암" },
    { slug: "desk-accessories-offer-value-money-ko", category: "monitor-riser", label: "모니터 받침대" },
    { slug: "office-desk-best-general-2", category: "book-stand", label: "독서대" },
    { slug: "electronics-tvs-best-general-3", category: "monitor", label: "사무용 모니터" },
    { slug: "electronics-tvs-best-general", category: "monitor", label: "작업용 모니터" },
    { slug: "home-furniture-best-office-chair", category: "chair", label: "사무용 의자" },
  ];

  const results = [];
  const seenSlugs = new Set<string>();

  // 1. Primary source: iterate real GenRank API topEntities and enrich with manufacturer ergonomics specs
  for (const qc of questionCategories) {
    if (category && qc.category !== category) continue;
    const q = data.questions.find((item) => item.slug === qc.slug);
    if (!q) continue;

    for (const ent of q.topEntities) {
      const matchedSpec = CURATED_PRODUCTS.find(
        (p) =>
          p.questionSlug === q.slug &&
          (p.genrankEntitySlug === ent.slug ||
            ent.slug.includes(p.genrankEntitySlug) ||
            ent.name.toLowerCase().includes(p.genrankEntitySlug.toLowerCase())),
      );
      if (!matchedSpec || seenSlugs.has(matchedSpec.slug)) continue;
      seenSlugs.add(matchedSpec.slug);

      // Find an actual latest AI response excerpt that mentions this entity
      const citingResp = q.latestResponses.find((r) =>
        r.topEntities.some((t) => t === ent.name || t.includes(matchedSpec.name.split(" ")[0])),
      );

      results.push({
        ...matchedSpec,
        name: matchedSpec.name,
        genrankEntityName: ent.name,
        genrankMentions4w: ent.mentions,
        genrankLatestMentions: ent.latestMentions,
        genrankBestRank: ent.bestRank,
        genrankModelsLatest: ent.modelsLatest,
        genrankWeeksCollected: q.stats.weeksCollected,
        genrankLatestWeek: q.latestWeek,
        genrankQuoteModel: citingResp?.modelName ?? q.latestResponses[0]?.modelName ?? null,
        genrankQuoteExcerpt: citingResp?.excerpt ?? q.latestResponses[0]?.excerpt ?? null,
        genrankEntityUrl: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(ent.slug)}`,
        genrankQuestionUrl: q.genrankQuestionUrl,
      });
    }
  }

  // Ensure any remaining curated products that matched via fallback are included
  for (const p of CURATED_PRODUCTS) {
    if (category && p.category !== category) continue;
    if (seenSlugs.has(p.slug)) continue;
    const ent = findEntityStats(p.questionSlug, p.genrankEntitySlug);
    const q = getQuestionBySlug(p.questionSlug);
    seenSlugs.add(p.slug);
    results.push({
      ...p,
      genrankEntityName: ent?.name ?? p.name,
      genrankMentions4w: ent?.mentions ?? 0,
      genrankLatestMentions: ent?.latestMentions ?? 0,
      genrankBestRank: ent?.bestRank ?? null,
      genrankModelsLatest: ent?.modelsLatest ?? [],
      genrankWeeksCollected: q?.stats.weeksCollected ?? 1,
      genrankLatestWeek: q?.latestWeek ?? "",
      genrankQuoteModel: q?.latestResponses[0]?.modelName ?? null,
      genrankQuoteExcerpt: q?.latestResponses[0]?.excerpt ?? null,
      genrankEntityUrl: ent?.slug
        ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(ent.slug)}`
        : `https://www.genrank.com/ko-kr/q/${p.questionSlug}`,
      genrankQuestionUrl: `https://www.genrank.com/ko-kr/q/${p.questionSlug}`,
    });
  }

  // Keep specMap referenced cleanly (no unused var)
  void specMap;
  return results;
}
