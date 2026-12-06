import { UtensilsCrossed } from "lucide-react";
import { MENU_PRESETS, type MenuPresetId } from "../utils/dynamicClusterer";

interface ClusteringControlBarProps {
  preset: MenuPresetId;
  onPresetChange: (p: MenuPresetId) => void;
  expressCount: number;
  incubatingCount: number;
}

export function ClusteringControlBar({
  preset,
  onPresetChange,
  expressCount,
  incubatingCount,
}: ClusteringControlBarProps) {
  const activeMenu = MENU_PRESETS.find((m) => m.id === preset) ?? MENU_PRESETS[0];

  return (
    <div className="max-w-6xl mx-auto px-6 pt-4">
      <div className="rounded-2xl bg-amber-50/70 border border-amber-200/90 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1E293B] mr-1">
              <UtensilsCrossed className="w-4 h-4 text-[#B45309]" />
              <span>校務策展菜單：</span>
            </span>
            {MENU_PRESETS.map((m) => {
              const active = preset === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onPresetChange(m.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                    active
                      ? "bg-[#1E293B] text-white shadow-xs"
                      : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs sm:text-sm font-semibold text-[#1E293B] shrink-0">
            本桌嚴選：直通車 <span className="text-[#15803D]">{expressCount}</span> 條 ｜ 孵化室{" "}
            <span className="text-[#B45309]">{incubatingCount}</span> 條
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600">{activeMenu.desc}</p>
      </div>
    </div>
  );
}
