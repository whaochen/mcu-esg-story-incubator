import { useState } from "react";
import { Flame, ArrowRight, ExternalLink, CheckCircle2, Puzzle } from "lucide-react";
import { EvidenceGapBadge } from "./EvidenceGapBadge";
import type { ConstellationStory } from "../data/mockConstellations";

interface Act3DualTrackProps {
  stories: ConstellationStory[];
  onWarmUp: (id: string) => void;
  onOpenFledge: (story: ConstellationStory) => void;
}

const CAMPUS_FILTERS = ["全部校區", "桃園校區", "台北校區", "金門分部", "美國分校"] as const;

function getTempLabel(temp: number): string {
  if (temp >= 40) return "40°C 準備破殼";
  if (temp >= 38) return "38°C 發酵中";
  return "36°C 萌芽中";
}

export function Act3DualTrack({ stories, onWarmUp, onOpenFledge }: Act3DualTrackProps) {
  const [campusFilter, setCampusFilter] = useState<string>("全部校區");

  const expressStories = stories.filter((s) => s.track === "express");
  const incubatingStories = stories.filter(
    (s) => s.track === "incubating" && (campusFilter === "全部校區" || s.campus === campusFilter)
  );
  const archivedStories = stories.filter((s) => s.track === "archived");

  return (
    <div className="bg-[#FAF9F6] text-[#1F2937]">
      <div className="max-w-6xl mx-auto px-6 py-16 space-y-24">
        {/* 免孵直通車（原生熟成） */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
              ✨ 免孵直通車（永續報告書跨頁樣張）
            </h2>
            <p className="text-sm text-[#4B5563] max-w-md">
              沿著實線而來，這些故事已具備完整跨年度實證，核對後即可直接破殼離巢。
            </p>
          </div>

          <div className="space-y-10">
            {expressStories.map((story) => (
              <article
                key={story.id}
                className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12"
              >
                <div className="lg:col-span-7 p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-stone-200 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-stone-400">
                      <span>{story.campus} · {story.department}</span>
                      <span>{story.yearStart}–{story.yearEnd}</span>
                    </div>
                    <h3 className="text-2xl font-serif font-bold leading-snug text-[#1F2937]">
                      {story.title}
                    </h3>
                    <p className="text-sm text-[#B45309] font-medium">{story.subtitle}</p>
                    <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed pt-2">
                      {story.draftExcerpt}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-4">
                    {[...story.griTags, ...story.starsTags].map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 rounded-full bg-[#FAF9F6] border border-stone-200 text-xs text-stone-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 p-8 bg-[#FAF9F6]/60 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      歷年報導實證（{story.nodes.length} 篇）
                    </h4>
                    <div className="space-y-3 border-l-2 border-[#15803D]/30 pl-4">
                      {story.nodes.map((node, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-semibold text-[#15803D]">{node.year}</span>
                            <a
                              href={node.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-stone-400 hover:text-[#15803D] inline-flex items-center gap-1"
                            >
                              原文 <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                          <p className="text-xs font-medium text-[#1F2937]">{node.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenFledge(story)}
                    className="w-full py-3 px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition shadow-xs"
                  >
                    <span>30 秒核對確認</span>
                    <ArrowRight className="w-4 h-4" />
                    <span>離巢</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 故事孵化室 */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold">故事孵化室</h2>
            <div className="flex flex-wrap gap-1.5">
              {CAMPUS_FILTERS.map((campus) => (
                <button
                  key={campus}
                  onClick={() => setCampusFilter(campus)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    campusFilter === campus
                      ? "bg-[#1F2937] text-white"
                      : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {campus}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {incubatingStories.map((story) => {
              const ready = story.temperature >= 40;
              const progressPct = ((story.temperature - 34) / 6) * 100;
              return (
                <article
                  key={story.id}
                  className="bg-white rounded-2xl border border-stone-200 p-7 flex flex-col justify-between space-y-6 shadow-xs"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span>{story.campus} · {story.department}</span>
                      <span className="font-mono">{story.yearStart}–{story.yearEnd}</span>
                    </div>

                    <h3 className="text-xl font-serif font-bold text-[#1F2937] leading-snug">
                      {story.title}
                    </h3>
                    <p className="text-sm text-[#4B5563] leading-relaxed">{story.draftExcerpt}</p>

                    <div className="pt-2 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#B45309] inline-flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5" />
                          {getTempLabel(story.temperature)}
                        </span>
                        <span className="text-stone-400">36°C 萌芽 ➔ 38°C 發酵 ➔ 40°C 破殼</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            ready ? "bg-[#15803D]" : "bg-[#B45309]"
                          }`}
                          style={{ width: `${Math.min(100, Math.max(20, progressPct))}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#FAF9F6] border border-amber-200/80 p-4 flex items-start gap-2.5 text-xs text-stone-700">
                      <Puzzle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <span>{story.missingPuzzle}</span>
                    </div>

                    <EvidenceGapBadge story={story} />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    {!ready ? (
                      <button
                        onClick={() => onWarmUp(story.id)}
                        className="flex-1 py-2.5 px-4 rounded-xl border border-[#B45309] text-[#B45309] hover:bg-amber-50 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <Flame className="w-4 h-4" />
                        <span>幫故事加溫（+2°C）</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => onOpenFledge(story)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>確認破殼離巢</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 2026 已收錄典藏區 */}
        {archivedStories.length > 0 && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-8 space-y-4">
            <h2 className="text-lg font-serif font-semibold text-[#15803D]">
              2026 已收錄典藏（{archivedStories.length} 則）
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {archivedStories.map((s) => (
                <div key={s.id} className="bg-white rounded-xl p-4 border border-emerald-100 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937]">{s.title}</p>
                    <p className="text-xs text-stone-500 mt-0.5">{s.campus} · {s.department}</p>
                  </div>
                  <button
                    onClick={() => onOpenFledge(s)}
                    className="text-xs text-[#15803D] font-medium hover:underline shrink-0 ml-3"
                  >
                    檢視卡片
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
