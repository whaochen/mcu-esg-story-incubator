import { SlidersHorizontal } from "lucide-react";

export interface StoryCriteria {
  version: string;
  updated_at: string;
  governance_note: string;
  mature_thresholds: {
    min_year_span: number;
    min_article_count: number;
    require_evidence_or_institutionalization: boolean;
  };
  incubating_thresholds: {
    min_article_count: number;
  };
}

export const DEFAULT_CRITERIA: StoryCriteria = {
  version: "v1.0",
  updated_at: "2026-12-05",
  governance_note: "由永續發展處與校務單位共識訂定，調整門檻參數後重新執行管線即可自動更新故事分類",
  mature_thresholds: {
    min_year_span: 3,
    min_article_count: 3,
    require_evidence_or_institutionalization: true,
  },
  incubating_thresholds: {
    min_article_count: 2,
  },
};

export function CriteriaSummaryCard({ criteria }: { criteria: StoryCriteria }) {
  return (
    <div id="criteria-panel" className="max-w-6xl mx-auto px-6 pt-6">
      <div className="rounded-2xl bg-white border border-stone-200 p-4 sm:p-5 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2937]">
            <SlidersHorizontal className="w-4 h-4 text-[#15803D]" />
            <span>目前故事熟成評鑑標準（Governance-as-Config）</span>
          </div>
          <span className="text-xs font-mono text-stone-500">
            版本 {criteria.version} · 更新日期 {criteria.updated_at}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 px-3.5 py-2.5">
            <span className="text-stone-500">免孵直通車時間跨度：</span>
            <strong className="text-[#15803D]">至少 {criteria.mature_thresholds.min_year_span} 個年份</strong>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 px-3.5 py-2.5">
            <span className="text-stone-500">免孵直通車報導篇數：</span>
            <strong className="text-[#15803D]">至少 {criteria.mature_thresholds.min_article_count} 篇</strong>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 px-3.5 py-2.5">
            <span className="text-stone-500">孵化室潛力主線門檻：</span>
            <strong className="text-[#B45309]">至少 {criteria.incubating_thresholds.min_article_count} 篇關聯報導</strong>
          </div>
        </div>

        <p className="text-xs text-stone-500">
          {criteria.governance_note}（直通車故事預設標示為「直通車・待編審」，須具備明確主體／場域連結、具體成果佐證且無未解矛盾，未經人工核實不得逕稱可直接入冊。）
        </p>
      </div>
    </div>
  );
}
