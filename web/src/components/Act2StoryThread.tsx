import { useEffect, useRef, useState } from "react";
import { Sparkles, Flame, ExternalLink } from "lucide-react";
import type { ConstellationStory } from "../data/mockConstellations";

interface Act2StoryThreadProps {
  story: ConstellationStory;
}

export function Act2StoryThread({ story }: Act2StoryThreadProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const windowH = window.innerHeight;
        const total = rect.height - windowH * 0.4;
        const current = windowH * 0.65 - rect.top;
        const nextP = Math.max(0, Math.min(1, current / Math.max(1, total)));
        setProgress((prev) => (Math.abs(prev - nextP) > 0.01 ? nextP : prev));
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const displayNodes = story.nodes.slice(0, 3);
  const thresholds = [0.18, 0.42, 0.65];
  const pathLength = 1000;
  const dashOffset = pathLength * (1 - Math.min(1, progress * 1.15));
  const showSummaryCard = progress >= 0.72;
  const showSplit = progress >= 0.84;

  return (
    <section
      ref={containerRef}
      className="relative w-full overflow-hidden pt-16 pb-20"
      style={{
        background: "linear-gradient(180deg, #0B1120 0%, #1E293B 35%, #FAF9F6 100%)",
      }}
    >
      <div className="max-w-4xl mx-auto px-6 relative">
        <div className="flex justify-end mb-6">
          <span className="text-[11px] text-slate-300 border border-white/15 bg-white/5 px-3 py-1 rounded-full">
            動態精選故事線｜隨語料庫自動更新
          </span>
        </div>

        <div className="hidden md:block absolute left-1/2 top-10 bottom-0 -translate-x-1/2 w-24 pointer-events-none">
          <svg viewBox="0 0 100 1000" preserveAspectRatio="none" className="w-full h-full">
            <path d="M 50 0 L 50 760" fill="none" stroke="rgba(251, 191, 36, 0.15)" strokeWidth="2" />
            <path
              d="M 50 0 L 50 760"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="3"
              strokeDasharray={pathLength}
              strokeDashoffset={dashOffset}
              style={{ filter: "drop-shadow(0 0 8px rgba(245, 158, 11, 0.65))" }}
            />
          </svg>
        </div>

        <div className="text-center max-w-xl mx-auto mb-20 relative z-10">
          <p className="text-xs tracking-widest uppercase text-amber-300/90 mb-3">
            金線串珠 · 跨年度敘事
          </p>
          <p className="text-lg sm:text-xl font-serif text-slate-100 leading-relaxed">
            當時間軸展開，散落於不同年份的校園報導開始產生共鳴——
          </p>
        </div>

        <div className="space-y-12 relative z-10">
          {displayNodes.map((node, idx) => {
            const lit = progress >= (thresholds[idx] ?? 0.5);
            const isLeft = idx % 2 === 0;
            return (
              <div
                key={`${node.year}-${idx}`}
                className={`flex flex-col md:flex-row items-center gap-4 transition-all duration-700 ${
                  lit ? "opacity-100 translate-y-0" : "opacity-25 translate-y-4"
                } ${isLeft ? "md:flex-row" : "md:flex-row-reverse"}`}
              >
                <div className="md:w-[43%] bg-white/95 backdrop-blur rounded-2xl border border-stone-200 p-6 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono font-bold text-[#B45309]">{node.year}</span>
                    <a
                      href={node.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-stone-500 hover:text-[#15803D] inline-flex items-center gap-1 font-medium"
                    >
                      《銘傳一週》 <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <h3 className="font-serif font-bold text-lg text-[#1E293B]">{node.title}</h3>
                  <p className="text-sm sm:text-base text-[#1E293B] leading-relaxed">{node.excerpt}</p>
                </div>

                {/* 中央發光節點 + 年份里程碑大字 + 橫向導引線 */}
                <div className="hidden md:flex md:w-[14%] items-center justify-center relative">
                  <div
                    className={`h-[2px] w-full absolute top-1/2 -translate-y-1/2 ${
                      lit ? "bg-amber-400/60" : "bg-slate-600/40"
                    }`}
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`w-4 h-4 rounded-full border-2 transition-all duration-500 ${
                        lit
                          ? "bg-amber-400 border-white scale-125 shadow-[0_0_16px_rgba(251,191,36,0.9)]"
                          : "bg-slate-700 border-slate-500"
                      }`}
                    />
                    <span className="mt-1.5 px-2 py-0.5 rounded bg-slate-900/90 text-amber-300 font-mono text-sm font-bold shadow">
                      {node.year}
                    </span>
                  </div>
                </div>

                <div className="hidden md:block md:w-[43%]" />
              </div>
            );
          })}
        </div>

        <div
          className={`mt-24 max-w-2xl mx-auto transition-all duration-700 relative z-10 ${
            showSummaryCard ? "opacity-100 translate-y-0" : "opacity-20 translate-y-6"
          }`}
        >
          <div className="rounded-2xl bg-white border-2 border-[#B45309]/40 p-8 text-center shadow-md space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-[#B45309] text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              {story.campus} · {story.yearStart}–{story.yearEnd}
            </span>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#1F2937] leading-snug">
              單看是一則校園新聞；串起來，就是銘傳深耕多年的永續影響力。
            </h3>
            <p className="text-sm text-[#4B5563] leading-relaxed">{story.draftExcerpt}</p>
          </div>
        </div>

        <div
          className={`mt-14 transition-all duration-700 ${
            showSplit ? "opacity-100 translate-y-0" : "opacity-25 translate-y-4"
          }`}
        >
          <div className="hidden sm:block max-w-xl mx-auto h-16">
            <svg viewBox="0 0 400 80" className="w-full h-full">
              <path d="M 200 0 C 200 40, 90 35, 90 80" fill="none" stroke="#15803D" strokeWidth="2.5" />
              <path
                d="M 200 0 C 200 40, 310 35, 310 80"
                fill="none"
                stroke="#B45309"
                strokeWidth="2.5"
                strokeDasharray="6 6"
              />
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
            <div className="rounded-2xl bg-white border border-[#15803D]/30 p-5 flex items-start gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F2937]">發光實線（脈絡完整）➔ 免孵直通、直接入冊</p>
                <p className="text-xs text-[#4B5563] mt-1">
                  歷年實證與數據齊全的故事，直接呈現報告書跨頁樣張，30 秒核對即可破殼離巢。
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-dashed border-[#B45309]/50 p-5 flex items-start gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-full bg-amber-50 text-[#B45309] flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F2937]">虛線（尚缺拼圖）➔ 進入孵化室一起加溫</p>
                <p className="text-xs text-[#4B5563] mt-1">
                  已具雛形但缺少關鍵量化數據或人物訪談的故事，邀請各系所一起補上最後一塊拼圖。
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
