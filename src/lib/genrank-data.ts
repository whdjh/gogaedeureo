import rawData from "../../data/genrank.json";

export interface GenRankEntity {
  id: string;
  slug: string;
  name: string;
  mentions: number;
  latestMentions: number;
  bestRank: number;
  modelsLatest: string[];
}

export interface GenRankResponseItem {
  modelId: string;
  modelName: string;
  measuredAt: string;
  weekStart: string;
  excerpt: string;
  entityCount: number;
  topEntities: string[];
  flags: {
    mentionsEyeLevel: boolean;
    mentionsAngleDeg: boolean;
    mentionsExactAngleNum: boolean;
    mentionsDeskHeight: boolean;
    mentionsHeightCm: boolean;
    mentionsLoadMargin: boolean;
    mentionsWarranty: boolean;
  };
}

export interface GenRankQuestion {
  slug: string;
  text: string;
  category: string;
  categoryLabel: string;
  categoryKey: string;
  genrankQuestionUrl: string;
  genrankCategoryUrl: string;
  latestWeek: string;
  stats: {
    weeksCollected: number;
    totalAnswers: number;
    mentionsEyeLevel: number;
    mentionsExactAngleNum: number;
    mentionsDeskHeight: number;
    mentionsHeightCm: number;
    mentionsLoadMargin: number;
    mentionsWarranty: number;
  };
  weeklyStats: Array<{
    weekStart: string;
    answers: number;
    eyeLevel: number;
    exactAngle: number;
    deskHeight: number;
  }>;
  topEntities: GenRankEntity[];
  latestResponses: GenRankResponseItem[];
}

export interface GenRankSnapshot {
  fetchedAt: string;
  latestWeek: string;
  weeks: string[];
  summary: {
    questionCount: number;
    weeksCount: number;
    totalAnswers: number;
    mentionsEyeLevel: number;
    mentionsExactAngleNum: number;
    mentionsDeskHeight: number;
    mentionsLoadMargin: number;
    mentionsWarranty: number;
  };
  questions: GenRankQuestion[];
}

export function getGenRankData(): GenRankSnapshot {
  return rawData as GenRankSnapshot;
}

export function getQuestionBySlug(slug: string): GenRankQuestion | undefined {
  return getGenRankData().questions.find((q) => q.slug === slug);
}

export function formatWeekKo(weekStart: string): string {
  const parts = weekStart.split("-");
  if (parts.length !== 3) return weekStart;
  return `${parts[0]}년 ${Number(parts[1])}월 ${Number(parts[2])}일 주`;
}

const QUESTION_TITLE_FALLBACK: Record<string, string> = {
  "office-desk-best-general-3": "책상 넓게 쓰는 모니터암 추천해 줘",
  "office-desk-best-general-2": "공부할 때 쓰기 좋은 독서대 추천해 줘",
  "desk-accessories-offer-value-money-ko": "가성비 좋은 데스크 정리용품은?",
  "electronics-tvs-best-general-3": "가성비 좋은 사무용 모니터 추천해 줘",
  "electronics-tvs-best-general": "디자인 작업용 모니터 추천해 줘",
  "home-furniture-best-office-chair": "허리에 좋은 사무용 의자 추천해 줘",
  "electronics-computers-best-general": "대학생 노트북 추천해 줘",
};

export function getQuestionDisplayTitle(q: Pick<GenRankQuestion, "slug" | "text">): string {
  if (!q.text || q.text === q.slug) {
    return QUESTION_TITLE_FALLBACK[q.slug] ?? q.text ?? q.slug;
  }
  return q.text;
}

export function findEntityStats(questionSlug: string, entitySlugMatch: string): GenRankEntity | undefined {
  const q = getQuestionBySlug(questionSlug);
  if (!q) return undefined;
  return q.topEntities.find(
    (e) =>
      e.slug === entitySlugMatch ||
      e.slug.includes(entitySlugMatch) ||
      e.name.toLowerCase().includes(entitySlugMatch.toLowerCase()),
  );
}
