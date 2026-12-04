import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeftRight, ArrowUp, Pause, Play } from "lucide-react";

type FlowMode = "main" | "hitl" | "anti_hallucination" | "daily_flip";

const FLOW_MODES: { id: FlowMode; label: string; color: string; desc: string }[] = [
  {
    id: "main",
    label: "① 全鏈路主資料流",
    color: "bg-amber-500 text-slate-950",
    desc: "20,561 篇《銘傳一週》語料經黑名單閘門排除 40% 雜訊後，依序通過六大 AI 引擎並分流至免孵直通車與故事孵化室。",
  },
  {
    id: "hitl",
    label: "② 人機協作加溫迴圈",
    color: "bg-amber-500 text-slate-950",
    desc: "05 五維診斷若發現缺數據或缺衝突，將送入故事孵化室，經師長補件加溫後重新評分，達標才准予破殼離巢。",
  },
  {
    id: "anti_hallucination",
    label: "③ 防幻覺退件紅線",
    color: "bg-rose-500 text-white",
    desc: "02 無實質永續價值直接封存；06 RAG 草稿若無原始網址引註或人工簽核未過，強制觸發珊瑚紅線退回重寫。",
  },
  {
    id: "daily_flip",
    label: "④ 每日增量跨年翻轉",
    color: "bg-sky-500 text-slate-950",
    desc: "GitHub Actions 每日自動增量抓取新刊，回灌至 03 跨年聚類與 04 知識圖譜，讓單點報導隨時間翻轉為跨年故事線。",
  },
];

const HIGHLIGHT_MAP: Record<FlowMode, Set<string>> = {
  main: new Set(["wp", "gate", "e01", "e02", "e03", "e04", "e05", "e06", "express", "incubator", "ckpt", "gha", "pages"]),
  hitl: new Set(["e05", "incubator", "hitl"]),
  anti_hallucination: new Set(["e02", "e06", "hitl"]),
  daily_flip: new Set(["gha", "ckpt", "pages", "e03", "e04"]),
};

const SIX_ENGINES = [
  { id: "e01", title: "01 NER 拆解", sub: "人物／社區／校區" },
  { id: "e02", title: "02 GRI/STARS", sub: "Enum 鎖死標準" },
  { id: "e03", title: "03 跨年聚類", sub: "Embeddings+HDBSCAN" },
  { id: "e04", title: "04 知識圖譜", sub: "跨屆傳承脈絡" },
  { id: "e05", title: "05 五維診斷", sub: "缺口分析與評分" },
  { id: "e06", title: "06 RAG 溯源", sub: "100% 原始網址引註" },
];

export function MasterArchitectureBlueprint() {
  const [mode, setMode] = useState<FlowMode>("main");
  const [autoPlay, setAutoPlay] = useState(true);
  const activeSet = HIGHLIGHT_MAP[mode];
  const currentMeta = FLOW_MODES.find((m) => m.id === mode)!;

  useEffect(() => {
    if (!autoPlay) return;
    const order: FlowMode[] = ["main", "hitl", "anti_hallucination", "daily_flip"];
    const timer = setInterval(() => {
      setMode((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 6000);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const handleSelectMode = (next: FlowMode) => {
    setAutoPlay(false);
    setMode(next);
  };

  const nodeCls = (id: string, ring = "border-amber-400/60 shadow-[0_0_18px_rgba(245,158,11,0.18)]") =>
    `rounded-xl border p-3.5 transition-all duration-300 ${
      activeSet.has(id)
        ? `bg-slate-900/90 ${ring} opacity-100 scale-[1.01]`
        : "bg-slate-900/40 border-white/10 opacity-30"
    }`;

  return (
    <div className="rounded-2xl bg-[#0B1120] border border-white/15 p-5 sm:p-7 shadow-xl space-y-6">
      {/* 標題與 4 顆互動濾鏡按鈕 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
            Interactive Architecture Blueprint
          </span>
          <h2 className="text-lg sm:text-xl font-serif font-semibold text-white mt-0.5">
            銘傳永續故事孵化器：全鏈路工程與 MRV 稽核全景圖
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FLOW_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => handleSelectMode(m.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                mode === m.id ? m.color : "bg-white/10 text-slate-300 hover:bg-white/15"
              }`}
            >
              {m.label}
            </button>
          ))}
          <button
            onClick={() => setAutoPlay((v) => !v)}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 border border-white/15 text-slate-300 hover:bg-white/10 inline-flex items-center gap-1"
          >
            {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{autoPlay ? "暫停" : "自動演示"}</span>
          </button>
        </div>
      </div>

      {/* 嚴格 CSS Grid 四大區塊 + 背景「由繁入簡」動態粒子流 */}
      <div className="relative">
        <svg
          viewBox="0 0 1000 320"
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
        >
          {/* 左欄 -> 中欄（繁）：16 顆錯開速度的小光點 */}
          {Array.from({ length: 16 }, (_, i) => {
            const y = 70 + (i % 5) * 38;
            return (
              <circle key={`in-${i}`} r="2.2" fill="#FBBF24" opacity="0.75">
                <animateMotion
                  dur={`${1.8 + (i % 4) * 0.4}s`}
                  begin={`${i * 0.18}s`}
                  repeatCount="indefinite"
                  path={`M 235 ${y} L 285 ${y}`}
                />
              </circle>
            );
          })}
          {/* 黑名單閘門下方：灰色微粒緩慢下墜淡出 */}
          {[0, 1, 2, 3].map((i) => (
            <circle key={`drop-${i}`} r="2" fill="#64748B" opacity="0.6">
              <animateMotion
                dur="2.4s"
                begin={`${i * 0.55}s`}
                repeatCount="indefinite"
                path={`M ${115 + i * 10} 230 L ${115 + i * 10} 285`}
              />
            </circle>
          ))}

          {/* 中欄 -> 右欄（簡）：2 條粗實平滑發光主光束 */}
          <path d="M 735 120 L 775 100" fill="none" stroke="#10B981" strokeWidth="2.5" strokeOpacity="0.45" />
          <circle r="4" fill="#10B981">
            <animateMotion dur="1.6s" repeatCount="indefinite" path="M 735 120 L 775 100" />
          </circle>
          <path d="M 735 180 L 775 170" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeOpacity="0.45" />
          <circle r="4" fill="#F59E0B">
            <animateMotion dur="1.6s" begin="0.6s" repeatCount="indefinite" path="M 735 180 L 775 170" />
          </circle>

          {/* 防幻覺退件紅線：右欄往中欄逆向紅色脈衝 */}
          {mode === "anti_hallucination" && (
            <circle r="4.5" fill="#FB7185">
              <animateMotion dur="1.2s" repeatCount="indefinite" path="M 775 245 L 735 230" />
            </circle>
          )}

          {/* 每日增量跨年翻轉：底部往上噴發青藍色光點 */}
          {mode === "daily_flip" &&
            [0, 1, 2].map((i) => (
              <circle key={`up-${i}`} r="3.5" fill="#38BDF8">
                <animateMotion
                  dur="1.4s"
                  begin={`${i * 0.4}s`}
                  repeatCount="indefinite"
                  path={`M ${480 + i * 20} 315 L ${480 + i * 20} 240`}
                />
              </circle>
            ))}
        </svg>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 左欄｜資料擷取與淨化 */}
        <div className="lg:col-span-3 rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-400">左欄｜資料擷取與淨化</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">20,561 篇原始紀實</span>
          </div>
          <div className="space-y-3 my-auto">
            <div className={nodeCls("wp")}>
              <p className="text-xs font-semibold text-white">《銘傳一週》WP REST API</p>
              <p className="text-[11px] text-amber-400 mt-0.5">20,561 篇十年紀實</p>
            </div>
            <div className={nodeCls("gate", "border-slate-400/50")}>
              <p className="text-xs font-semibold text-white">規則黑名單閘門</p>
              <p className="text-[11px] text-slate-400 mt-0.5">排除 40% 雜訊（零 AI 成本）</p>
            </div>
          </div>
        </div>

        {/* 中欄｜六大 AI 引擎核心 (2x3 整齊網格) */}
        <div className="lg:col-span-6 rounded-2xl bg-white/[0.03] border border-amber-500/25 p-4 flex flex-col justify-between gap-3 relative">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-amber-400">中欄｜六大 AI 引擎核心</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">60% 有效語料 ➔ 聚類收斂</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-auto">
            {SIX_ENGINES.map((eng) => (
              <div
                key={eng.id}
                className={nodeCls(
                  eng.id,
                  mode === "anti_hallucination"
                    ? "border-rose-400/70 shadow-[0_0_16px_rgba(251,113,133,0.2)]"
                    : mode === "daily_flip"
                    ? "border-sky-400/70 shadow-[0_0_16px_rgba(56,189,248,0.2)]"
                    : "border-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.18)]"
                )}
              >
                <p className="text-xs font-semibold text-amber-200">{eng.title}</p>
                <p className="text-[10px] text-slate-400 mt-1">{eng.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 右欄｜應用與人機協作 */}
        <div className="lg:col-span-3 rounded-2xl bg-white/[0.03] border border-emerald-500/25 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-emerald-400">右欄｜應用與人機協作</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">精選跨年度永續故事線</span>
          </div>
          <div className="space-y-2.5 my-auto">
            <div className={nodeCls("express", "border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.18)]")}>
              <p className="text-xs font-semibold text-emerald-300">✨ 免孵直通車</p>
              <p className="text-[10px] text-slate-400 mt-0.5">原生熟成 · 跨頁樣張</p>
            </div>
            <div className={nodeCls("incubator")}>
              <p className="text-xs font-semibold text-amber-300">故事孵化室</p>
              <p className="text-[10px] text-slate-400 mt-0.5">36°C ➔ 40°C 補件加溫</p>
            </div>
            <div className={nodeCls("hitl", mode === "anti_hallucination" ? "border-rose-400/70" : "border-emerald-400/60")}>
              <p className="text-xs font-semibold text-white">師長補件與人工簽核</p>
              <p className="text-[10px] text-slate-400 mt-0.5">破殼離巢 ➔ 報告書草稿</p>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* 底部橫條｜MRV 雲端自動化底座 */}
      <div className="rounded-2xl bg-white/[0.03] border border-sky-500/25 p-4 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-sky-400">
          <span>底部橫條｜MRV 雲端自動化底座</span>
          <ArrowUp className="w-4 h-4 text-sky-400/70" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className={nodeCls("ckpt", "border-sky-400/60")}>
            <p className="text-xs font-semibold text-sky-200">checkpoint.jsonl</p>
            <p className="text-[10px] text-slate-400 mt-0.5">每 50 篇斷點存檔</p>
          </div>
          <div className={nodeCls("gha", "border-sky-400/60")}>
            <p className="text-xs font-semibold text-sky-200">GitHub Actions</p>
            <p className="text-[10px] text-slate-400 mt-0.5">每日 02:00 自動增量</p>
          </div>
          <div className={nodeCls("pages", "border-sky-400/60")}>
            <p className="text-xs font-semibold text-sky-200">Cloudflare Pages</p>
            <p className="text-[10px] text-slate-400 mt-0.5">靜態部署零月費</p>
          </div>
        </div>
      </div>

      {/* 工程運作說明 */}
      <motion.div
        key={mode}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-slate-900/90 border border-white/10 px-4 py-3 text-xs sm:text-sm text-slate-200"
      >
        {currentMeta.desc}
      </motion.div>
    </div>
  );
}
