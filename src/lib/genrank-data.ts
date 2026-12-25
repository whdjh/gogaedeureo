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
