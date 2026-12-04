import type { ConstellationStory } from "../data/mockConstellations";

export interface EvidenceGapResult {
  generalGaps: string[];
  culturalReminders: string[];
}

const CULTURAL_KEYWORDS = [
  "原住民",
  "原民",
  "部落",
  "文化祭",
  "族語",
  "社區",
  "在地",
  "usr",
  "伴讀",
  "老街",
  "文化傳承",
  "共學",
];

/**
 * 依據故事線欄位安全推估「通用永續報告書證據缺口」與「原住民／文化傳承／社區共融脈絡提醒」。
 * 面對空值或缺漏欄位時安全降級，不拋出例外。
 */
export function analyzeEvidenceGaps(story: Partial<ConstellationStory>): EvidenceGapResult {
  const generalGaps: string[] = [];
  const culturalReminders: string[] = [];

  const title = story.title ?? "";
  const subtitle = story.subtitle ?? "";
  const excerpt = story.draftExcerpt ?? "";
  const missing = story.missingPuzzle ?? "";
  const nodes = Array.isArray(story.nodes) ? story.nodes : [];
  const tags = [...(story.griTags ?? []), ...(story.starsTags ?? [])];
  const combined = `${title} ${subtitle} ${excerpt} ${missing} ${tags.join(" ")}`.toLowerCase();

  // 1. 通用證據缺口檢查
  const hasMetric = /\d+\s*(人|人次|公噸|kw|%|家|場|小時|年)/.test(combined);
  if (!hasMetric || missing.includes("數據") || missing.includes("公斤") || missing.includes("人次")) {
    generalGaps.push("缺少量化成效數據（如人次、減碳量、經費或場次）");
  }

  const yearSpan = (story.yearEnd ?? 0) - (story.yearStart ?? 0) + 1;
  if (yearSpan < 3 || nodes.length < 3) {
    generalGaps.push("缺少跨年度延續紀錄");
  }

  if (missing.includes("回饋") || missing.includes("訪談") || (story.temperature ?? 0) < 40) {
    generalGaps.push("缺少利害關係人或合作單位回饋");
  }

  if (tags.length === 0 || nodes.length === 0) {
    generalGaps.push("待人工核對 MRV 原始出處與指標對齊");
  }

  if (generalGaps.length === 0) {
    generalGaps.push("待人工核對 MRV 原始出處與指標對齊");
  }

  // 2. 原住民／文化傳承／社區共融專屬脈絡提醒
  const isCulturalOrCommunity = CULTURAL_KEYWORDS.some((kw) => combined.includes(kw));
  if (isCulturalOrCommunity) {
    culturalReminders.push("是否具備長期陪伴與文化尊重脈絡（避免僅呈現單次活動或表面打卡）");
    culturalReminders.push("是否缺少部落、社區或合作單位的雙向回饋與共學紀錄");
    culturalReminders.push("是否串聯課程、社團傳承或系所永續行動");
  }

  return { generalGaps, culturalReminders };
}
