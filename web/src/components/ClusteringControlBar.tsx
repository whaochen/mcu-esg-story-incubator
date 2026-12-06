import { Sliders, CheckSquare, Square } from "lucide-react";
import type { ClusterDimensions } from "../utils/dynamicClusterer";

interface ClusteringControlBarProps {
  dims: ClusterDimensions;
  onToggleDim: (key: keyof ClusterDimensions) => void;
  minYearSpan: number;
  onMinYearSpanChange: (v: number) => void;
  minMatureCount: number;
  onMinMatureCountChange: (v: number) => void;
  expressCount: number;
  incubatingCount: number;
}

export function ClusteringControlBar({
  dims,
  onToggleDim,
  minYearSpan,
  onMinYearSpanChange,
  minMatureCount,
  onMinMatureCountChange,
  expressCount,
  incubatingCount,
}: ClusteringControlBarProps) {
  const dimOptions: { key: keyof ClusterDimensions; label: string }[] = [
    { key: "theme", label: "核心主題" },
    { key: "campus", label: "推動校區" },
    { key: "indicator", label: "永續指標 (GRI/STARS)" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 pt-4">
      <div className="rounded-2xl bg-amber-50/60 border border-amber-200/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* 左側：可勾選聚類維度組合 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1E293B] mr-1">
            <Sliders className="w-4 h-4 text-[#B45309]" />
            <span>故事線聚類維度（可複選）：</span>
          </span>
          {dimOptions.map(({ key, label }) => {
            const active = dims[key];
            return (
              <button
                key={key}
                onClick={() => onToggleDim(key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                  active
                    ? "bg-[#1E293B] text-white shadow-xs"
                    : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
                }`}
              >
                {active ? <CheckSquare className="w-3.5 h-3.5 text-amber-400" /> : <Square className="w-3.5 h-3.5" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* 右側：免孵門檻快速試算 + 即時分流結果 */}
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-xl px-3 py-1.5">
            <span className="text-stone-500">直通門檻：</span>
            <select
              value={minYearSpan}
              onChange={(e) => onMinYearSpanChange(Number(e.target.value))}
              className="font-semibold text-[#15803D] bg-transparent focus:outline-none"
            >
              <option value={3}>跨度 ≥ 3 年</option>
              <option value={5}>跨度 ≥ 5 年</option>
            </select>
            <span className="text-stone-300">|</span>
            <select
              value={minMatureCount}
              onChange={(e) => onMinMatureCountChange(Number(e.target.value))}
              className="font-semibold text-[#15803D] bg-transparent focus:outline-none"
            >
              <option value={3}>≥ 3 篇</option>
              <option value={10}>≥ 10 篇</option>
              <option value={30}>≥ 30 篇</option>
            </select>
          </div>

          <span className="font-medium text-[#1E293B]">
            直通車 <strong className="text-[#15803D]">{expressCount}</strong> 條 ｜ 孵化室{" "}
            <strong className="text-[#B45309]">{incubatingCount}</strong> 條
          </span>
        </div>
      </div>
    </div>
  );
}
