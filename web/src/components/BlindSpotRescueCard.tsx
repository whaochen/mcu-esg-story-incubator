import { Lightbulb, Sprout, RotateCcw } from "lucide-react";
import type { MaturityFilter } from "./StoryFilterBar";

interface BlindSpotRescueCardProps {
  filteredCount: number;
  suggestions: string[];
  maturity: MaturityFilter;
  onSelectSuggestion: (term: string) => void;
  onSwitchToSprouting: () => void;
  onReset: () => void;
}

export function BlindSpotRescueCard({
  filteredCount,
  suggestions,
  maturity,
  onSelectSuggestion,
  onSwitchToSprouting,
  onReset,
}: BlindSpotRescueCardProps) {
  return (
    <div className="max-w-6xl mx-auto px-6 pt-5">
      <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-[#B45309] flex items-center justify-center shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-semibold text-[#1F2937]">
                盲點與線索救援（目前直接命中 {filteredCount} 筆）
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                可能因《銘傳一週》報導用詞不同，或該主題尚在累積中、未達跨年度成熟門檻。您可以點擊下方關聯詞延伸探索，或切換查看萌芽中線索：
              </p>
            </div>
          </div>

          <button
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-[#1F2937] shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重設篩選</span>
          </button>
        </div>

        {/* 一鍵延伸搜尋標籤 */}
        {suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-500">延伸關聯詞：</span>
            {suggestions.map((term) => (
              <button
                key={term}
                onClick={() => onSelectSuggestion(term)}
                className="px-3 py-1 rounded-full bg-white border border-amber-300/80 text-xs font-medium text-[#B45309] hover:bg-amber-100/70 transition"
              >
                + {term}
              </button>
            ))}
          </div>
        )}

        {/* 切換查看萌芽中線索 */}
        {maturity !== "sprouting" && (
          <div className="pt-1">
            <button
              onClick={onSwitchToSprouting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition shadow-xs"
            >
              <Sprout className="w-4 h-4" />
              <span>切換查看萌芽中線索</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
