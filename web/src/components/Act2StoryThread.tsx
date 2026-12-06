import { motion } from "framer-motion";
import { Sparkles, Flame, ExternalLink } from "lucide-react";
import type { ConstellationStory } from "../data/mockConstellations";

interface Act2StoryThreadProps {
  story: ConstellationStory;
}

export function Act2StoryThread({ story }: Act2StoryThreadProps) {
  const displayNodes = story.nodes.slice(0, 3);

  return (
    <section
      className="relative w-full overflow-hidden py-14 px-6"
      style={{
        background: "linear-gradient(180deg, #0B1120 0%, #1E293B 32%, #FAF9F6 100%)",
      }}
    >
      <div className="max-w-6xl mx-auto space-y-10">
        {/* 頂部標示與引言 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs tracking-widest uppercase text-amber-300/90">
              金線串珠 · 由左至右跨年度敘事
            </p>
            <p className="text-lg sm:text-xl font-serif text-slate-100 mt-1">
              當時間軸由左至右展開，散落於不同年份的校園報導開始產生共鳴——
            </p>
          </div>
          <span className="text-[11px] text-slate-300 border border-white/15 bg-white/5 px-3 py-1 rounded-full self-start sm:self-auto shrink-0">
            動態精選故事線｜隨語料庫自動更新
          </span>
        </div>

        {/* 水平橫向時間軸（Left-to-Right） */}
        <div className="relative pt-4">
          {/* 水平貫穿金線（桌機版） */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            style={{ transformOrigin: "left" }}
            className="hidden md:block absolute left-8 right-8 top-[22px] h-[2.5px] bg-gradient-to-r from-amber-500/40 via-amber-400 to-emerald-400 shadow-[0_0_12px_rgba(245,158,11,0.6)]"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            {displayNodes.map((node, idx) => (
              <motion.div
                key={`${node.year}-${idx}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: 0.2 + idx * 0.2 }}
                className="flex flex-col items-center md:items-start"
              >
                {/* 年份圓點里程碑 */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-4 h-4 rounded-full bg-amber-400 border-2 border-white shadow-[0_0_14px_rgba(251,191,36,0.9)]" />
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900/90 text-amber-300 font-mono text-sm font-bold">
                    {node.year}
                  </span>
                </div>

                {/* 報導節點卡片 */}
                <div className="w-full flex-1 bg-white/95 backdrop-blur rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#B45309]">{node.year} 年紀實</span>
                      <a
                        href={node.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-stone-500 hover:text-[#15803D] inline-flex items-center gap-1 font-medium"
                      >
                        《銘傳一週》 <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-[#1E293B] leading-snug">
                      {node.title}
                    </h3>
                    <p className="text-sm text-[#1E293B] leading-relaxed">{node.excerpt}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* 匯聚成完整的永續故事主題卡 + 雙軌分流說明 */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="space-y-5"
        >
          <div className="rounded-2xl bg-white border-2 border-[#B45309]/40 p-6 sm:p-7 text-center shadow-sm space-y-2.5 max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-[#B45309] text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              {story.campus} · {story.yearStart}–{story.yearEnd}
            </span>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#1E293B] leading-snug">
              單看是一則校園新聞；串起來，就是銘傳深耕多年的永續影響力。
            </h3>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              {story.draftExcerpt}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
            <div className="rounded-2xl bg-white border border-[#15803D]/30 p-4 flex items-start gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">發光實線（脈絡完整）➔ 免孵直通、直接入冊</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  歷年實證齊全的故事，可作為校務政策對話與對外敘事基準版本。
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-dashed border-[#B45309]/50 p-4 flex items-start gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-full bg-amber-50 text-[#B45309] flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">虛線（尚缺拼圖）➔ 進入孵化室共創脈絡</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  時間軸尚在延展中的潛力主線，適合作為與業務單位交流對話的起點。
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
