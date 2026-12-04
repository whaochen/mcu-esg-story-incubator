import { Search, X, RotateCcw } from "lucide-react";

export type MaturityFilter = "all" | "mature" | "sprouting";

interface StoryFilterBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  campus: string;
  onCampusChange: (c: string) => void;
  maturity: MaturityFilter;
  onMaturityChange: (m: MaturityFilter) => void;
  filteredCount: number;
  totalCount: number;
  onReset: () => void;
}

const CAMPUS_OPTIONS = ["全部校區", "台北", "桃園", "金門", "美國"] as const;

const MATURITY_OPTIONS: { id: MaturityFilter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "mature", label: "跨年度成熟故事" },
  { id: "sprouting", label: "萌芽中線索" },
];

export function StoryFilterBar({
  query,
  onQueryChange,
  campus,
  onCampusChange,
  maturity,
  onMaturityChange,
  filteredCount,
  totalCount,
  onReset,
}: StoryFilterBarProps) {
  const hasActiveFilter = query.trim() !== "" || campus !== "全部校區" || maturity !== "all";

  return (
    <div className="max-w-6xl mx-auto px-6 pt-12">
      <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* 關鍵字搜尋框 */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="搜尋故事標題、摘要、系所、人物或 GRI / STARS 指標..."
              className="w-full pl-10 pr-9 py-2 rounded-xl border border-stone-200 bg-[#FAF9F6] text-sm text-[#1F2937] focus:outline-none focus:border-[#15803D]"
            />
            {query && (
              <button
                onClick={() => onQueryChange("")}
                aria-label="清除搜尋"
                className="absolute right-2.5 top-2.5 p-0.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* 即時統計與重設 */}
          <div className="flex items-center justify-between md:justify-end gap-3 text-xs text-stone-500 shrink-0">
            <span>
              顯示 <strong className="text-[#1F2937]">{filteredCount}</strong> / {totalCount} 筆
            </span>
            {hasActiveFilter && (
              <button
                onClick={onReset}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 text-[#B45309] hover:bg-amber-50 font-medium transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重設篩選</span>
              </button>
            )}
          </div>
        </div>

        {/* 校區膠囊 + 成熟度切換 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {CAMPUS_OPTIONS.map((c) => {
              const active = campus === c;
              return (
                <button
                  key={c}
                  onClick={() => onCampusChange(c)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    active
                      ? "bg-[#1F2937] text-white"
                      : "bg-[#FAF9F6] border border-stone-200 text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MATURITY_OPTIONS.map((m) => {
              const active = maturity === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onMaturityChange(m.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    active
                      ? "bg-[#15803D] text-white"
                      : "bg-[#FAF9F6] border border-stone-200 text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
