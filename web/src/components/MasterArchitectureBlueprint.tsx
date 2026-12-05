import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, ShieldCheck, Cpu, BarChart3 } from "lucide-react";
import type { StoryCriteria } from "./CriteriaSummaryCard";

export interface BlueprintStats {
  corpusTotal: number;
  totalFetched: number;
  passedAi: number;
  excludedCount: number;
  matureCount: number;
  incubatingCount: number;
  lastUpdated: string;
  criteria: StoryCriteria;
}

type FlowMode = "main" | "noise_gate" | "ai_anti_hallucination" | "daily_recalc";

const FLOW_MODES: { id: FlowMode; label: string; badgeCls: string; desc: string }[] = [
  {
    id: "main",
    label: "① 全鏈路語料淘金主流程",
    badgeCls: "bg-amber-500 text-slate-950",
    desc: "金色語料粒子從 WP API 流入，經規則篩選、批次打包與六大語意核心精煉，最終分流至免孵直通車與故事孵化室。",
  },
  {
    id: "noise_gate",
    label: "② 零成本雜訊分流閘門",
    badgeCls: "bg-slate-200 text-slate-950",
    desc: "大量灰色雜訊粒子在第一層規則黑名單處精準向下分流進入「零 AI 成本排除槽」，在進 AI 前省下大量算力。",
  },
  {
    id: "ai_anti_hallucination",
    label: "③ 六大語意精煉與防幻覺紅線",
    badgeCls: "bg-rose-500 text-white",
    desc: "依序點亮中央六大 AI 子引擎，並演示無原始網址出處的推測被紅色防幻覺閘門攔截退回。",
  },
  {
    id: "daily_recalc",
    label: "④ 每日增量與規則重算閉環",
    badgeCls: "bg-sky-500 text-slate-950",
    desc: "演示《銘傳一週》新報導入庫或調整 story_criteria.json 門檻後，潛力故事自動跨越門檻晉升至免孵直通車的動態軌跡。",
  },
];

const HIGHLIGHT_MAP: Record<FlowMode, Set<string>> = {
  main: new Set(["wp", "gate", "e01", "e02", "e03", "e04", "e05", "e06", "express", "incubator", "ckpt", "gha", "pages"]),
  noise_gate: new Set(["wp", "gate", "noise_bin"]),
  ai_anti_hallucination: new Set(["e01", "e02", "e03", "e04", "e05", "e06", "hitl"]),
  daily_recalc: new Set(["gha", "ckpt", "pages", "e03", "e05", "incubator", "express"]),
};

interface NodeSpec {
  id: string;
  title: string;
  sub: string;
  mechanism: string;
  mrvStandard: string;
  metric: (s: BlueprintStats) => string;
}

const NODE_SPECS: Record<string, NodeSpec> = {
  wp: {
    id: "wp",
    title: "《銘傳一週》WP REST API",
    sub: "官方十年紀實語料源頭",
    mechanism: "直接透過 WordPress REST API 分頁擷取白名單分類，免除 HTML 爬蟲脆弱性。",
    mrvStandard: "強制保留每篇文章唯一 post_id、發布日期與永久網址（wp_url）。",
    metric: (s) => `母體 ${s.corpusTotal.toLocaleString()} 篇（2026/12 基準 20,561 篇起算）`,
  },
  gate: {
    id: "gate",
    title: "前置規則黑名單閘門",
    sub: "零 AI 成本過濾",
    mechanism: "依分類白/黑名單與標題關鍵字（停水電、抽獎、考試日程等）先行剔除純行政雜訊。",
    mrvStandard: "排除項目仍記錄於 checkpoint.jsonl（標記 excluded_rule）供稽核覆查。",
    metric: (s) => `已盤點 ${s.totalFetched.toLocaleString()} 篇，已篩除雜訊 ${s.excludedCount.toLocaleString()} 篇`,
  },
  noise_bin: {
    id: "noise_bin",
    title: "零 AI 成本排除槽",
    sub: "省下大量算力與 Token",
    mechanism: "命中規則閘門之例行公告直接落入此槽，不送入語言模型。",
    mrvStandard: "零模型推論成本，100% 規則可解釋。",
    metric: (s) => `已累計省下 ${s.excludedCount.toLocaleString()} 篇推論呼叫`,
  },
  e01: {
    id: "e01",
    title: "01 NER 實體辨識",
    sub: "人物／社區／校區／數據",
    mechanism: "透過 Batch Prompting 一次打包 10 篇報導，抽取關鍵人物、合作社區與量化指標。",
    mrvStandard: "Schema 強制型別鎖定，禁止捏造原文未提及之數據。",
    metric: (s) => `已結構化解析 ${s.passedAi.toLocaleString()} 篇永續語料`,
  },
  e02: {
    id: "e02",
    title: "02 GRI / STARS 嚴格 Enum",
    sub: "雙軌國際標準對齊",
    mechanism: "在 Pydantic Enum 字典內進行少樣本分類，同步對齊 GRI 與 AASHE STARS。",
    mrvStandard: "鎖死標準字典，嚴禁模型自創指標代碼或簡寫。",
    metric: () => "鎖定 9 項 GRI 準則 × 5 項 STARS 維度",
  },
  e03: {
    id: "e03",
    title: "03 HDBSCAN 跨年聚類",
    sub: "語意向量時間軸串珠",
    mechanism: "以 gemini-embedding-001 計算高維向量，將跨年度相同行動聚合成故事線。",
    mrvStandard: "嚴格套用 story_criteria.json 跨度與篇數門檻。",
    metric: (s) => `直通車門檻：跨度 >= ${s.criteria.mature_thresholds.min_year_span} 年且 >= ${s.criteria.mature_thresholds.min_article_count} 篇`,
  },
  e04: {
    id: "e04",
    title: "04 輕量知識圖譜",
    sub: "人 × 系所 × 社區關聯",
    mechanism: "串聯教師、系所、社區與年份關係網，發掘跨屆傳承與組織內化習慣。",
    mrvStandard: "每個關聯節點皆可反查對應之《銘傳一週》原始文章。",
    metric: (s) => `共收斂 ${s.matureCount + s.incubatingCount} 條跨單位永續脈絡`,
  },
  e05: {
    id: "e05",
    title: "05 評鑑尺規診斷",
    sub: "五維成熟度與觀察點",
    mechanism: "依據 story_criteria.json 自動分流「免孵直通車」與「故事孵化室」，並生成脈絡觀察點。",
    mrvStandard: "門檻參數化（Governance-as-Config），高層共識調整即自動重算。",
    metric: (s) => `直通車 ${s.matureCount} 條 ｜ 孵化室 ${s.incubatingCount} 條`,
  },
  e06: {
    id: "e06",
    title: "06 RAG 溯源鎖定",
    sub: "100% 原始網址引註",
    mechanism: "僅能依據已盤點之新聞紀實生成時間軸摘要與交流提綱。",
    mrvStandard: "無原始網址出處之陳述直接由防幻覺紅線攔截，杜絕漂綠。",
    metric: () => "100% 附帶《銘傳一週》永久網址引註",
  },
  express: {
    id: "express",
    title: "✨ 免孵直通車",
    sub: "跨年度成熟故事線",
    mechanism: "符合 mature_thresholds 的故事線直接呈現發展軌跡，支援一鍵複製時間軸與原文引註。",
    mrvStandard: "可作為校務政策對話與永續報告書對外敘事基準版本。",
    metric: (s) => `目前達標 ${s.matureCount} 條`,
  },
  incubator: {
    id: "incubator",
    title: "故事孵化室",
    sub: "跨年度潛力主線",
    mechanism: "符合 incubating_thresholds 但尚待延展的故事線，提供一鍵複製交流對話提綱。",
    mrvStandard: "作為永續處與業務單位共創脈絡的溫暖對話起點。",
    metric: (s) => `目前潛力主線 ${s.incubatingCount} 條`,
  },
  hitl: {
    id: "hitl",
    title: "Human-in-the-Loop 共創",
    sub: "跨單位交流與人工核定",
    mechanism: "由永續發展處與各系所師長共同核對脈絡、補充量化成效與利害關係人回饋。",
    mrvStandard: "AI 僅負責發現與診斷，最終對外發布權保留於校內人工治理。",
    metric: () => "100% 人工覆核把關",
  },
  ckpt: {
    id: "ckpt",
    title: "checkpoint.jsonl",
    sub: "斷點續傳與去重",
    mechanism: "每完成 50 篇文章即時寫入本機/Git 進度檔，遇 429 配額上限優雅停止不遺失。",
    mrvStandard: "以 post_id 嚴格去重，確保累計統計精準無誤。",
    metric: (s) => `已安全存檔 ${s.totalFetched.toLocaleString()} 筆`,
  },
  gha: {
    id: "gha",
    title: "GitHub Actions",
    sub: "每日 02:00 自動增量",
    mechanism: "每日台灣時間凌晨 02:00 自動抓取新刊並執行故事重聚，推回 main 分支。",
    mrvStandard: "自動化執行紀錄公開留存於 GitHub Actions 日誌。",
    metric: (s) => `最新資料日期：${s.lastUpdated}`,
  },
  pages: {
    id: "pages",
    title: "Cloudflare Pages",
    sub: "零月費靜態發布",
    mechanism: "監聽 main 分支更新後自動建置發布，前端直接讀取最新匯出 JSON。",
    mrvStandard: "無常駐後端主機，零月費且高可用。",
    metric: () => "全球邊緣節點即時同步",
  },
};

const SIX_ENGINES = ["e01", "e02", "e03", "e04", "e05", "e06"] as const;

export function MasterArchitectureBlueprint({ stats }: { stats: BlueprintStats }) {
  const [mode, setMode] = useState<FlowMode>("main");
  const [autoPlay, setAutoPlay] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>("e05");

  const activeSet = HIGHLIGHT_MAP[mode];
  const currentMeta = FLOW_MODES.find((m) => m.id === mode)!;
  const activeSpec = NODE_SPECS[selectedNodeId] ?? NODE_SPECS.e05;

  useEffect(() => {
    if (!autoPlay) return;
    const order: FlowMode[] = ["main", "noise_gate", "ai_anti_hallucination", "daily_recalc"];
    const timer = setInterval(() => {
      setMode((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 6000);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const handleSelectMode = (next: FlowMode) => {
    setAutoPlay(false);
    setMode(next);
  };

  const nodeCls = (id: string, ring = "border-amber-400/60 shadow-[0_0_18px_rgba(245,158,11,0.18)]") => {
    const isSelected = selectedNodeId === id;
    const isHighlighted = activeSet.has(id);
    return `w-full text-left rounded-xl border p-3.5 transition-all duration-300 cursor-pointer ${
      isSelected
        ? "bg-slate-800/95 border-white ring-2 ring-amber-400/70 opacity-100 scale-[1.02]"
        : isHighlighted
        ? `bg-slate-900/90 ${ring} opacity-100 hover:border-white/50`
        : "bg-slate-900/40 border-white/10 opacity-35 hover:opacity-75"
    }`;
  };

  return (
    <div className="rounded-2xl bg-[#0B1120] border border-white/15 p-5 sm:p-7 shadow-xl space-y-6">
      {/* 標題與四種實戰運轉劇本切換列 */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
            Master Architecture Blueprint
          </span>
          <h2 className="text-lg sm:text-xl font-serif font-semibold text-white mt-0.5">
            語料淘金與校務脈絡動態全景圖（點擊任一節點檢視 MRV 規格）
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FLOW_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => handleSelectMode(m.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                mode === m.id ? m.badgeCls : "bg-white/10 text-slate-300 hover:bg-white/15"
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

      {/* 四大區域全景圖 + 背景動態粒子流 */}
      <div className="relative">
        <svg
          viewBox="0 0 1000 340"
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
        >
          {/* 左欄 -> 中欄（金色語料粒子流） */}
          {(mode === "main" || mode === "daily_recalc") &&
            Array.from({ length: 14 }, (_, i) => {
              const y = 70 + (i % 5) * 40;
              return (
                <circle key={`in-${i}`} r="2.2" fill="#FBBF24" opacity="0.8">
                  <animateMotion
                    dur={`${1.7 + (i % 4) * 0.4}s`}
                    begin={`${i * 0.2}s`}
                    repeatCount="indefinite"
                    path={`M 235 ${y} L 285 ${y}`}
                  />
                </circle>
              );
            })}

          {/* 劇本 ②：大量灰色雜訊粒子向下落入排除槽 */}
          {(mode === "noise_gate" || mode === "main") &&
            Array.from({ length: mode === "noise_gate" ? 10 : 4 }, (_, i) => (
              <circle key={`drop-${i}`} r={mode === "noise_gate" ? "2.8" : "2"} fill="#94A3B8" opacity="0.75">
                <animateMotion
                  dur={`${1.6 + (i % 3) * 0.3}s`}
                  begin={`${i * 0.25}s`}
                  repeatCount="indefinite"
                  path={`M ${95 + (i % 5) * 12} 175 L ${95 + (i % 5) * 12} 255`}
                />
              </circle>
            ))}

          {/* 中欄 -> 右欄（收斂光束） */}
          <path d="M 735 120 L 775 100" fill="none" stroke="#10B981" strokeWidth="2.5" strokeOpacity="0.4" />
          <circle r="4" fill="#10B981">
            <animateMotion dur="1.5s" repeatCount="indefinite" path="M 735 120 L 775 100" />
          </circle>
          <path d="M 735 185 L 775 175" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeOpacity="0.4" />
          <circle r="4" fill="#F59E0B">
            <animateMotion dur="1.5s" begin="0.6s" repeatCount="indefinite" path="M 735 185 L 775 175" />
          </circle>

          {/* 劇本 ③：防幻覺紅線攔截退回 */}
          {mode === "ai_anti_hallucination" && (
            <circle r="4.5" fill="#FB7185">
              <animateMotion dur="1.1s" repeatCount="indefinite" path="M 775 245 L 735 230" />
            </circle>
          )}

          {/* 劇本 ④：每日增量往上回灌 + 潛力故事晉升直通車 */}
          {mode === "daily_recalc" && (
            <>
              {[0, 1, 2].map((i) => (
                <circle key={`up-${i}`} r="3.5" fill="#38BDF8">
                  <animateMotion
                    dur="1.4s"
                    begin={`${i * 0.4}s`}
                    repeatCount="indefinite"
                    path={`M ${480 + i * 20} 330 L ${480 + i * 20} 240`}
                  />
                </circle>
              ))}
              <circle r="4" fill="#10B981">
                <animateMotion dur="1.4s" repeatCount="indefinite" path="M 880 180 L 880 105" />
              </circle>
            </>
          )}
        </svg>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* 左欄｜資料擷取與淨化 */}
          <div className="lg:col-span-3 rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">左欄｜資料擷取與淨化</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                {stats.corpusTotal.toLocaleString()} 篇
              </span>
            </div>
            <div className="space-y-2.5 my-auto">
              <button onClick={() => setSelectedNodeId("wp")} className={nodeCls("wp")}>
                <p className="text-xs font-semibold text-white">《銘傳一週》WP REST API</p>
                <p className="text-[11px] text-amber-400 mt-0.5">
                  基準 20,561 ➔ {stats.corpusTotal.toLocaleString()} 篇
                </p>
              </button>
              <button onClick={() => setSelectedNodeId("gate")} className={nodeCls("gate", "border-slate-400/50")}>
                <p className="text-xs font-semibold text-white">前置規則黑名單閘門</p>
                <p className="text-[11px] text-slate-400 mt-0.5">已盤點 {stats.totalFetched.toLocaleString()} 篇</p>
              </button>
              <button onClick={() => setSelectedNodeId("noise_bin")} className={nodeCls("noise_bin", "border-slate-500/50")}>
                <p className="text-xs font-semibold text-slate-300">零 AI 成本排除槽</p>
                <p className="text-[11px] text-slate-400 mt-0.5">已攔截 {stats.excludedCount.toLocaleString()} 篇雜訊</p>
              </button>
            </div>
          </div>

          {/* 中欄｜六大 AI 引擎核心 */}
          <div className="lg:col-span-6 rounded-2xl bg-white/[0.03] border border-amber-500/25 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-amber-400">中欄｜六大語意精煉核心</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                有效語料 {stats.passedAi.toLocaleString()} 篇 ➔ 聚類收斂
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-auto">
              {SIX_ENGINES.map((id) => {
                const spec = NODE_SPECS[id];
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedNodeId(id)}
                    className={nodeCls(
                      id,
                      mode === "ai_anti_hallucination"
                        ? "border-rose-400/70 shadow-[0_0_16px_rgba(251,113,133,0.2)]"
                        : mode === "daily_recalc"
                        ? "border-sky-400/70 shadow-[0_0_16px_rgba(56,189,248,0.2)]"
                        : "border-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.18)]"
                    )}
                  >
                    <p className="text-xs font-semibold text-amber-200">{spec.title}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{spec.sub}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 右欄｜應用與人機協作 */}
          <div className="lg:col-span-3 rounded-2xl bg-white/[0.03] border border-emerald-500/25 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-emerald-400">右欄｜應用與跨單位共創</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                共 {stats.matureCount + stats.incubatingCount} 條故事線
              </span>
            </div>
            <div className="space-y-2.5 my-auto">
              <button
                onClick={() => setSelectedNodeId("express")}
                className={nodeCls("express", "border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.18)]")}
              >
                <p className="text-xs font-semibold text-emerald-300">✨ 免孵直通車（{stats.matureCount} 條）</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  門檻：≥{stats.criteria.mature_thresholds.min_year_span} 年且 ≥{stats.criteria.mature_thresholds.min_article_count} 篇
                </p>
              </button>
              <button onClick={() => setSelectedNodeId("incubator")} className={nodeCls("incubator")}>
                <p className="text-xs font-semibold text-amber-300">故事孵化室（{stats.incubatingCount} 條）</p>
                <p className="text-[10px] text-slate-400 mt-0.5">跨年度潛力主線</p>
              </button>
              <button
                onClick={() => setSelectedNodeId("hitl")}
                className={nodeCls("hitl", mode === "ai_anti_hallucination" ? "border-rose-400/70" : "border-emerald-400/60")}
              >
                <p className="text-xs font-semibold text-white">Human-in-the-Loop 共創</p>
                <p className="text-[10px] text-slate-400 mt-0.5">業務單位交流與人工核定</p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 底部橫條｜MRV 雲端自動化底座 */}
      <div className="rounded-2xl bg-white/[0.03] border border-sky-500/25 p-4 space-y-3">
        <div className="text-[11px] font-mono text-sky-400">底部橫條｜MRV 雲端自動化底座</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(["ckpt", "gha", "pages"] as const).map((id) => {
            const spec = NODE_SPECS[id];
            return (
              <button key={id} onClick={() => setSelectedNodeId(id)} className={nodeCls(id, "border-sky-400/60")}>
                <p className="text-xs font-semibold text-sky-200">{spec.title}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{spec.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 整合底部：節點工程與 MRV 稽核規格抽屜 */}
      <motion.div
        key={activeSpec.id + mode}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-slate-900/95 border border-amber-500/35 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
              Node Inspector · 節點工程與 MRV 稽核規格
            </span>
            <h3 className="text-base font-semibold text-white mt-0.5">{activeSpec.title}</h3>
          </div>
          <span className="text-xs text-slate-400">{currentMeta.desc}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              <span>核心演算法／工程機制</span>
            </div>
            <p className="text-slate-300 leading-relaxed">{activeSpec.mechanism}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>MRV 稽核防呆標準</span>
            </div>
            <p className="text-slate-300 leading-relaxed">{activeSpec.mrvStandard}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>即時處理指標</span>
            </div>
            <p className="text-slate-200 font-medium leading-relaxed">{activeSpec.metric(stats)}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
