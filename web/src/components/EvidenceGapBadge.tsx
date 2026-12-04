import { AlertCircle, HeartHandshake } from "lucide-react";
import type { ConstellationStory } from "../data/mockConstellations";
import { analyzeEvidenceGaps } from "../utils/evidenceGapHelper";

interface EvidenceGapBadgeProps {
  story: ConstellationStory;
}

export function EvidenceGapBadge({ story }: EvidenceGapBadgeProps) {
  const { generalGaps, culturalReminders } = analyzeEvidenceGaps(story);

  return (
    <div className="space-y-2.5 pt-1">
      {/* 通用永續報告書證據缺口 */}
      <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-700">
          <AlertCircle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
          <span>報告書證據檢核提示</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {generalGaps.map((gap) => (
            <span
              key={gap}
              className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[11px] text-stone-600"
            >
              {gap}
            </span>
          ))}
        </div>
      </div>

      {/* 原住民／文化傳承／社區共融專屬脈絡提醒 */}
      {culturalReminders.length > 0 && (
        <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#15803D]">
            <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
            <span>社會共融與文化脈絡提醒</span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-stone-600">
            {culturalReminders.map((rem) => (
              <li key={rem}>{rem}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
