import { useState } from "react";
import { Copy, Check, ExternalLink, Compass, MessageSquareHeart } from "lucide-react";
import { EvidenceGapBadge } from "./EvidenceGapBadge";
import type { ConstellationStory } from "../data/mockConstellations";

interface Act3DualTrackProps {
  stories: ConstellationStory[];
}

export function Act3DualTrack({ stories }: Act3DualTrackProps) {
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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
      `${story.campus}｜時間跨度：${story.yearStart}–${story.yearEnd}（共 ${story.nodes.length} 篇）`,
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
    <div className="bg-[#FAF9F6] text-[#1F2937] relative">
      {/* Toast 提示 */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#1F2937] text-white px-4 py-2.5 text-xs font-medium shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 py-14 space-y-24">
        {/* 免孵直通車（跨年度成熟故事線） */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
              ✨ 免孵直通車（跨年度成熟故事線）
            </h2>
            <p className="text-sm text-[#4B5563] max-w-lg">
              沿著時間軸串聯散落的《銘傳一週》單點報導，呈現各單位跨年度累積的發展軌跡，可作為校務政策對話與對外敘事引用。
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
                    <div className="space-y-3 border-l-2 border-[#15803D]/30 pl-4 max-h-60 overflow-y-auto pr-1">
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
                    onClick={() => handleCopyTimeline(story)}
                    className="w-full py-3 px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition shadow-xs"
                  >
                    <Copy className="w-4 h-4" />
                    <span>複製脈絡時間軸與原文引註</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 故事孵化室（跨年度潛力主線） */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
              故事孵化室（跨年度潛力主線）
            </h2>
            <p className="text-sm text-[#4B5563] max-w-lg">
              時間軸與情節尚在延展中的潛力主線，適合作為永續處與業務單位交流討論、共同串聯後續進展的對話起點。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {incubatingStories.map((story) => (
              <article
                key={story.id}
                className="bg-white rounded-2xl border border-stone-200 p-7 flex flex-col justify-between space-y-6 shadow-xs"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span>{story.campus} · {story.department}</span>
                    <span className="font-mono">{story.yearStart}–{story.yearEnd}（{story.nodes.length} 篇）</span>
                  </div>

                  <h3 className="text-xl font-serif font-bold text-[#1F2937] leading-snug">
                    {story.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">{story.draftExcerpt}</p>

                  <div className="rounded-xl bg-[#FAF9F6] border border-amber-200/80 p-4 flex items-start gap-2.5 text-xs text-stone-700">
                    <Compass className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                    <span>{story.missingPuzzle}</span>
                  </div>

                  <EvidenceGapBadge story={story} />
                </div>

                <button
                  onClick={() => handleCopyDialogue(story)}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#B45309] text-[#B45309] hover:bg-amber-50 text-sm font-medium inline-flex items-center justify-center gap-2 transition"
                >
                  <MessageSquareHeart className="w-4 h-4" />
                  <span>複製交流對話提綱（與主責單位共創脈絡）</span>
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
