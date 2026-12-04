import { useState } from "react";
import { X, Download, Award, Archive, CheckCircle2, ExternalLink } from "lucide-react";
import type { ConstellationStory } from "../data/mockConstellations";

interface Act4FledgeModalProps {
  story: ConstellationStory | null;
  onClose: () => void;
  onMarkArchived: (storyId: string) => void;
}

export function Act4FledgeModal({ story, onClose, onMarkArchived }: Act4FledgeModalProps) {
  const [showHonorCard, setShowHonorCard] = useState(false);
  const [archivedDone, setArchivedDone] = useState(false);

  if (!story) return null;

  const handleDownloadDraft = () => {
    const md = [
      `# ${story.title}`,
      `> ${story.subtitle}`,
      ``,
      `- **校區／單位：** ${story.campus} · ${story.department}`,
      `- **時間跨度：** ${story.yearStart}–${story.yearEnd}`,
      `- **對齊指標：** ${[...story.griTags, ...story.starsTags].join("、")}`,
      ``,
      `## 永續報告書專章草稿`,
      story.draftExcerpt,
      ``,
      `## 原始報導佐證清單`,
      ...story.nodes.map((n) => `- **${n.year}**｜[${n.title}](${n.url}) — ${n.excerpt}`),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${story.id}-2026-esg-draft.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleArchive = () => {
    onMarkArchived(story.id);
    setArchivedDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-xl border border-stone-200 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-[#15803D] tracking-wider uppercase">
              破殼離巢工作台
            </span>
            <h3 className="text-xl font-serif font-semibold text-[#1F2937] mt-1">{story.title}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={handleDownloadDraft}
            className="flex flex-col items-start gap-2 p-4 rounded-xl border border-stone-200 hover:border-[#15803D] hover:bg-emerald-50/40 transition text-left"
          >
            <Download className="w-5 h-5 text-[#15803D]" />
            <span className="text-sm font-semibold text-[#1F2937]">① 下載報告書草稿</span>
            <span className="text-xs text-stone-500">含原始報導佐證清單 (.md)</span>
          </button>

          <button
            onClick={() => setShowHonorCard((v) => !v)}
            className="flex flex-col items-start gap-2 p-4 rounded-xl border border-stone-200 hover:border-[#B45309] hover:bg-amber-50/40 transition text-left"
          >
            <Award className="w-5 h-5 text-[#B45309]" />
            <span className="text-sm font-semibold text-[#1F2937]">② 榮譽故事卡</span>
            <span className="text-xs text-stone-500">預覽並匯出系所卡片</span>
          </button>

          <button
            onClick={handleArchive}
            disabled={archivedDone || story.track === "archived"}
            className="flex flex-col items-start gap-2 p-4 rounded-xl border border-stone-200 hover:border-[#1F2937] hover:bg-stone-50 transition text-left disabled:opacity-60"
          >
            {archivedDone || story.track === "archived" ? (
              <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
            ) : (
              <Archive className="w-5 h-5 text-[#1F2937]" />
            )}
            <span className="text-sm font-semibold text-[#1F2937]">
              {archivedDone || story.track === "archived" ? "已收錄至典藏館" : "③ 標記 2026 已收錄"}
            </span>
            <span className="text-xs text-stone-500">移入年度永續典藏館</span>
          </button>
        </div>

        {showHonorCard && (
          <div className="rounded-2xl border-2 border-[#B45309]/40 bg-[#FAF9F6] p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#B45309] font-medium">
              <span>2026 銘傳大學永續榮譽故事卡</span>
              <span>{story.campus} · {story.department}</span>
            </div>
            <h4 className="text-lg font-serif font-bold text-[#1F2937]">{story.title}</h4>
            <p className="text-sm text-stone-600 leading-relaxed">{story.draftExcerpt}</p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {[...story.griTags, ...story.starsTags].map((tag) => (
                <span key={tag} className="px-2.5 py-0.5 rounded-full bg-white border border-stone-200 text-xs text-stone-700">
                  {tag}
                </span>
              ))}
            </div>
            <div className="pt-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
              <span>時間跨度：{story.yearStart}–{story.yearEnd}（{story.nodes.length} 篇歷年實證）</span>
              <button
                onClick={() => window.print()}
                className="text-[#15803D] font-medium hover:underline inline-flex items-center gap-1"
              >
                列印／另存 PDF <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
