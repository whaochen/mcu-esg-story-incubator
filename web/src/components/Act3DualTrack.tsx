import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, ExternalLink, Compass, MessageSquareHeart, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { EvidenceGapBadge } from "./EvidenceGapBadge";
import { ContinuityChecksPanel } from "./ContinuityChecksPanel";
import { evaluateStoryContinuityFrontend } from "../utils/continuityEvaluator";
import type { ConstellationStory } from "../data/mockConstellations";

interface Act3DualTrackProps {
  stories: ConstellationStory[];
}

function formatCampusLabel(campus: string, department: string): string {
  const c = (campus || "").trim();
  const d = (department || "").trim();
  if (!c && !d) return "跨校區";
  if (!d || c === d) return c;
  if (!c) return d;
  return `${c} · ${d}`;
}

export function Act3DualTrack({ stories }: Act3DualTrackProps) {
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});

  const expressStories = stories.filter((s) => s.track === "express");
  const incubatingStories = stories.filter((s) => s.track === "incubating");

  const copyWithToast = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToastMsg(`已複製：${label}`);
      setTimeout(() => setToastMsg(null), 2600);
    } catch {
      setToastMsg("複製失敗，請手動選取文字");
      setTimeout(() => setToastMsg(null), 2600);
    }
  };

  const handleCopyTimeline = (story: ConstellationStory) => {
    const content = [
      `【${story.title}】`,
      `${formatCampusLabel(story.campus, story.department)}｜時間跨度：${story.yearStart}–${story.yearEnd}（共 ${story.nodes.length} 篇）`,
      `對齊指標：${[...story.griTags, ...story.starsTags].join("、")}`,
      ``,
      `發展軌跡紀要：`,
      story.draftExcerpt,
      ``,
      `歷年《銘傳一週》原文引註：`,
      ...story.nodes.map((n) => `- ${n.year}｜${n.title}（${n.url}）`),
    ].join("\n");
    copyWithToast(content, "脈絡時間軸與原文引註");
  };

  const handleCopyDialogue = (story: ConstellationStory) => {
    const content = [
      `您好！永續發展處在整理《銘傳一週》歷年紀實時，看見貴單位於「${story.title}」的長期耕耘（${story.yearStart}–${story.yearEnd}），非常值得納入學校整體永續敘事與大家分享。`,
      ``,
      `目前已串聯到的報導脈絡：`,
      ...story.nodes.slice(0, 3).map((n) => `- ${n.year}｜${n.title}（${n.url}）`),
      ``,
      `想與貴單位交流共創的延伸方向：`,
      `${story.missingPuzzle}`,
      ``,
      `若方便的話，期待與您約個時間輕鬆聊聊，一起把這段屬於銘傳的永續故事說得更完整！`,
    ].join("\n");
    copyWithToast(content, "交流對話提綱");
  };

  return (
    <div className="bg-[#FAF9F6] text-[#1E293B] relative">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#1E293B] text-white px-5 py-3 text-sm font-medium shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-14">
        {/* 免孵直通車（跨年度成熟故事線） */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200 pb-4">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E293B]">
              ✨ 免孵直通車（跨年度成熟故事線）
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl">
              沿著時間軸串聯散落的《銘傳一週》單點報導，呈現各單位跨年度累積的發展軌跡，可作為校務政策對話與對外敘事引用。
            </p>
          </div>

          <div className="space-y-8">
            {expressStories.map((story) => {
              const isExpanded = !!expandedMap[story.id];
              const totalNodes = story.nodes.length;
              // 預設顯示最具代表性的關鍵年份節點（起點、轉折、最新，最多 5 篇）
              const visibleNodes =
                isExpanded || totalNodes <= 5
                  ? story.nodes
                  : [
                      story.nodes[0],
                      story.nodes[Math.floor(totalNodes * 0.25)],
                      story.nodes[Math.floor(totalNodes * 0.5)],
                      story.nodes[Math.floor(totalNodes * 0.75)],
                      story.nodes[totalNodes - 1],
                    ];

              return (
                <article
                  key={story.id}
                  className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                >
                  {/* 左欄：高對比大字故事主體 */}
                  <div className="lg:col-span-6 p-7 sm:p-8 border-b lg:border-b-0 lg:border-r border-stone-200 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-sm font-semibold text-[#15803D]">
                          {formatCampusLabel(story.campus, story.department)}
                        </span>
                        <span className="font-mono text-sm font-semibold text-slate-500">
                          {story.yearStart}–{story.yearEnd}（{totalNodes} 篇）
                        </span>
                      </div>

                      <h3 className="text-2xl font-serif font-bold leading-snug text-[#1E293B]">
                        {story.title}
                      </h3>
                      <p className="text-base font-medium text-[#B45309]">{story.subtitle}</p>
                      <p className="text-base sm:text-lg text-[#1E293B] leading-relaxed pt-1">
                        {story.draftExcerpt}
                      </p>

                      <ContinuityChecksPanel
                        report={evaluateStoryContinuityFrontend(story)}
                        department={story.department}
                      />
                    </div>

                    <div className="space-y-4 pt-2">
                      <div className="flex flex-wrap gap-2">
                        {[...story.griTags, ...story.starsTags].map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1 rounded-full bg-[#FAF9F6] border border-stone-200 text-xs sm:text-sm font-medium text-slate-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <button
                        onClick={() => handleCopyTimeline(story)}
                        className="w-full py-3.5 px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-base font-medium inline-flex items-center justify-center gap-2 transition shadow-xs"
                      >
                        <Copy className="w-4 h-4" />
                        <span>複製脈絡時間軸與原文引註</span>
                      </button>
                    </div>
                  </div>

                  {/* 右欄：跨年度演進時間軸 */}
                  <div className="lg:col-span-6 p-7 sm:p-8 bg-[#FAF9F6]/70 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                        跨年度演進時間軸
                      </h4>

                      <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-emerald-600/30">
                        {visibleNodes.map((node, idx) => (
                          <div key={`${node.year}-${idx}`} className="relative flex items-start justify-between gap-3">
                            <span className="absolute -left-6 top-1.5 w-4 h-4 rounded-full bg-[#15803D] border-2 border-white shadow-xs" />
                            <div className="space-y-1 flex-1">
                              <span className="inline-block font-mono text-sm font-bold text-[#15803D]">
                                {node.year}
                              </span>
                              <p className="text-base font-medium text-[#1E293B] leading-snug">
                                {node.title}
                              </p>
                            </div>
                            <a
                              href={node.url}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 mt-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-white text-xs sm:text-sm font-medium text-[#15803D] hover:bg-emerald-50 inline-flex items-center gap-1 transition"
                            >
                              <span>閱讀原文</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>

                    {totalNodes > 5 && (
                      <button
                        onClick={() =>
                          setExpandedMap((prev) => ({ ...prev, [story.id]: !isExpanded }))
                        }
                        className="w-full py-2.5 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-[#1E293B] inline-flex items-center justify-center gap-1.5 transition"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>收合為關鍵年份節點</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>展開完整 {totalNodes} 篇歷年時間軸</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 故事孵化室（跨年度潛力主線） */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200 pb-4">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E293B]">
              故事孵化室（跨年度潛力主線）
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl">
              時間軸與情節尚在延展中的潛力主線，適合作為永續處與業務單位交流討論、共同串聯後續進展的對話起點。
            </p>
          </div>

          {incubatingStories.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#B45309]/40 bg-amber-50/40 p-7 sm:p-8 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 text-[#B45309] font-semibold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>孵化室動態運作看板</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#1E293B]">
                目前潛力主線皆已熟成並駛入「免孵直通車」
              </h3>
              <p className="text-base text-[#1E293B] leading-relaxed">
                系統正持續盤點《銘傳一週》歷史與最新報導（依據目前評鑑標準：須同時符合跨度 ≥ 3 年、≥ 3 篇且通過五項延續性檢核，始進入「直通車・待編審」）。當後續語料聚類出累積 ≥ 2 篇、時間軸尚在延展中或待補證的主線時，將自動進駐此區，作為永續處與各單位對話共創的起點。
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#criteria-panel"
                  className="px-4 py-2 rounded-xl border border-[#B45309] text-[#B45309] hover:bg-amber-100/60 text-sm font-medium transition"
                >
                  查看目前評鑑標準
                </a>
                <Link
                  to="/archive"
                  className="px-4 py-2 rounded-xl bg-[#1E293B] text-white hover:bg-slate-800 text-sm font-medium transition"
                >
                  前往語料典藏館
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {incubatingStories.map((story) => (
                <article
                  key={story.id}
                  className="bg-white rounded-2xl border border-stone-200 p-7 flex flex-col justify-between space-y-6 shadow-xs"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-sm font-semibold text-[#B45309]">
                        {formatCampusLabel(story.campus, story.department)}
                      </span>
                      <span className="font-mono text-sm font-semibold text-slate-500">
                        {story.yearStart}–{story.yearEnd}（{story.nodes.length} 篇）
                      </span>
                    </div>

                    <h3 className="text-2xl font-serif font-bold text-[#1E293B] leading-snug">
                      {story.title}
                    </h3>
                    <p className="text-base text-[#1E293B] leading-relaxed">{story.draftExcerpt}</p>

                    <div className="rounded-xl bg-[#FAF9F6] border border-amber-200/80 p-4 flex items-start gap-2.5 text-sm text-[#1E293B]">
                      <Compass className="w-4 h-4 text-[#B45309] shrink-0 mt-1" />
                      <span>{story.missingPuzzle}</span>
                    </div>

                    <EvidenceGapBadge story={story} />

                    <ContinuityChecksPanel
                      report={evaluateStoryContinuityFrontend(story)}
                      department={story.department}
                    />
                  </div>

                  <button
                    onClick={() => handleCopyDialogue(story)}
                    className="w-full py-3 px-4 rounded-xl border border-[#B45309] text-[#B45309] hover:bg-amber-50 text-base font-medium inline-flex items-center justify-center gap-2 transition"
                  >
                    <MessageSquareHeart className="w-4 h-4" />
                    <span>複製交流對話提綱（與主責單位共創脈絡）</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
