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
    title: "01 校務實體與單位辨識",
    sub: "推動單位／校區／利害關係人",
    mechanism: "透過受控 Prompt 從非結構化校刊報導中，萃取出推動單位、所屬校區、利害關係人與行動年份。",
    mrvStandard: "打破資訊孤島，將散落在兩萬多篇線性新聞裡的各處室與分部足跡重新歸戶。",
    metric: (s) => `已結構化解析 ${s.passedAi.toLocaleString()} 篇永續語料`,
  },
  e02: {
    id: "e02",
    title: "02 雙軌指標嚴格字典鎖定",
    sub: "GRI × STARS Enum 映射",
    mechanism: "導入受控 Enum 字典（對齊 GRI 與 AASHE STARS），強制模型只能從標準代碼中映射，杜絕自由發揮。",
    mrvStandard: "確保跨年口徑一致，讓 2016 年與 2026 年的報導能用同一套標準對話。",
    metric: () => "鎖定 9 項 GRI 準則 × 5 項 STARS 維度",
  },
  e03: {
    id: "e03",
    title: "03 跨年度主題語意聚類",
    sub: "多維度交集時間軸串接",
    mechanism: "依「主責單位 × 雙軌指標 × 核心主題」進行多維度交集聚類，將不同年度的單點報導自動串接為連續時間軸。",
    mrvStandard: "嚴格套用 story_criteria.json 跨度與篇數門檻。",
    metric: (s) => `直通車門檻：跨度 >= ${s.criteria.mature_thresholds.min_year_span} 年且 >= ${s.criteria.mature_thresholds.min_article_count} 篇`,
  },
  e04: {
    id: "e04",
    title: "04 跨單位與時間軸關聯網絡",
    sub: "四維度結構化關聯索引",
    mechanism: "建立「主題—單位—年份—原文」四維度結構化關聯索引（JSON），完整保留同一脈絡下的跨處室協作軌跡。",
    mrvStandard: "每個關聯節點皆可反查對應之《銘傳一週》原始文章。",
    metric: (s) => `共收斂 ${s.matureCount + s.incubatingCount} 條跨單位永續脈絡`,
  },
  e05: {
    id: "e05",
    title: "05 可調式熟成評鑑尺規",
    sub: "story_criteria.json 動態分流",
    mechanism: "採「規則與資料分離（story_criteria.json）」，依時間跨度、報導密度與實證具體度自動分流「直通車」與「孵化室」。",
    mrvStandard: "治理標準公開透明，一旦高層與各單位共識修改參數，全站分類一鍵重算更新。",
    metric: (s) => `直通車 ${s.matureCount} 條 ｜ 孵化室 ${s.incubatingCount} 條`,
  },
  e06: {
    id: "e06",
    title: "06 原文溯源與防幻覺鎖定",
    sub: "100% 原始報導 ID 與連結",
    mechanism: "強制每段脈絡摘要與時間軸節點皆綁定《銘傳一週》原始報導 ID、日期與外部連結，拒絕無根據的腦補推論。",
    mrvStandard: "建立高層信任底線，每一條線索都「句句有出處、篇篇可回查」。",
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
    title: "跨單位脈絡交流",
    sub: "政策參照與校史回溯",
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
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const activeSet = HIGHLIGHT_MAP[mode];
  const currentMeta = FLOW_MODES.find((m) => m.id === mode)!;
  const focusNodeId = hoveredNodeId ?? selectedNodeId;
  const activeSpec = NODE_SPECS[focusNodeId] ?? NODE_SPECS.e05;

  useEffect(() => {
    if (!autoPlay) return;
    const order: FlowMode[] = ["main", "noise_gate", "ai_anti_hallucination", "daily_recalc"];
    const stepNodes: Record<FlowMode, string> = {
      main: "e01",
      noise_gate: "gate",
      ai_anti_hallucination: "e06",
      daily_recalc: "e05",
    };
    const timer = setInterval(() => {
      setMode((prev) => {
        const next = order[(order.indexOf(prev) + 1) % order.length];
        setSelectedNodeId(stepNodes[next]);
        return next;
      });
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
    return `w-full text-left rounded-lg border p-2.5 transition-all duration-300 cursor-pointer backdrop-blur-xs ${
      isSelected
        ? "bg-slate-900/75 border-white ring-2 ring-amber-400/70 opacity-100"
        : isHighlighted
        ? `bg-slate-900/60 ${ring} opacity-100 hover:border-white/50`
        : "bg-slate-900/35 border-white/10 opacity-40 hover:opacity-75"
    }`;
  };

  return (
    <div className="rounded-2xl bg-[#0B1120] border border-white/15 p-4 sm:p-5 shadow-xl space-y-3.5">
      {/* 標題與四種實戰運轉劇本切換列 */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="shrink-0">
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
            Master Architecture Blueprint · 點擊任一節點檢視 MRV 規格
          </span>
          <h2 className="text-lg sm:text-xl font-serif font-semibold text-white mt-0.5 sm:whitespace-nowrap">
            語料淘金與校務脈絡動態全景圖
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

      {/* 四大區域全景圖 + 高密度神經匯流排 (Neural Data Bus) */}
      <div className="relative">
        <svg
          viewBox="0 0 1000 320"
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
        >
          {/* 左欄 -> 匯流排：32 條高密度萬篇語料洪流（強烈呈現 20,569 篇份量感） */}
          {Array.from({ length: 28 }, (_, i) => {
            const y1 = 36 + (i % 14) * 18;
            const y2 = 45 + (i % 7) * 34;
            return (
              <g key={`dense-${i}`}>
                <path
                  d={`M 230 ${y1} C 244 ${y1}, 246 ${y2}, 258 ${y2}`}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="0.8"
                  opacity={mode === "main" || mode === "noise_gate" ? 0.28 : 0.08}
                />
                <circle r="1.8" fill="#FBBF24" opacity={mode === "main" ? 0.9 : 0.25}>
                  <animateMotion
                    dur={`${1.1 + (i % 5) * 0.25}s`}
                    begin={`${i * 0.11}s`}
                    repeatCount="indefinite"
                    path={`M 230 ${y1} C 244 ${y1}, 246 ${y2}, 258 ${y2}`}
                  />
                </circle>
              </g>
            );
          })}

          {/* 黑名單閘門 -> 零 AI 成本排除槽：大量灰色雜訊粒子向下墜落 */}
          {Array.from({ length: 10 }, (_, i) => (
            <circle
              key={`drop-${i}`}
              r={mode === "noise_gate" ? "2.6" : "1.8"}
              fill="#94A3B8"
              opacity={mode === "noise_gate" ? 0.9 : 0.45}
            >
              <animateMotion
                dur={`${1.2 + (i % 3) * 0.3}s`}
                begin={`${i * 0.18}s`}
                repeatCount="indefinite"
                path={`M ${85 + (i % 5) * 14} 185 L ${85 + (i % 5) * 14} 265`}
              />
            </circle>
          ))}

          {/* 中央垂直語料匯流排 (Data Bus Spine) */}
          <line x1="258" y1="24" x2="258" y2="296" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          {Array.from({ length: 12 }, (_, i) => 36 + i * 23).map((py) => (
            <circle key={py} cx="258" cy={py} r="2.5" fill="#F59E0B" opacity="0.65" />
          ))}

          {/* 匯流排 -> 中欄六大核心：60 條高密度交錯三次貝茲曲線（Spotlight 聚焦高亮） */}
          {[
            { id: "e01", tx: 295, ty: 95, color: "#F59E0B" },
            { id: "e02", tx: 445, ty: 95, color: "#10B981" },
            { id: "e03", tx: 595, ty: 95, color: "#F59E0B" },
            { id: "e04", tx: 295, ty: 205, color: "#38BDF8" },
            { id: "e05", tx: 445, ty: 205, color: "#10B981" },
            { id: "e06", tx: 595, ty: 205, color: "#FB7185" },
          ].flatMap((target) =>
            Array.from({ length: 10 }, (_, j) => {
              const sy = 36 + ((j * 2 + (target.ty > 150 ? 3 : 0)) % 12) * 23;
              const cx1 = 258 + (target.tx - 258) * 0.42;
              const cy1 = sy + (j % 2 === 0 ? -24 : 24);
              const cx2 = 258 + (target.tx - 258) * 0.72;
              const cy2 = target.ty + (j % 3 - 1) * 28;
              const isLit = focusNodeId === target.id;
              return (
                <path
                  key={`bus-${target.id}-${j}`}
                  d={`M 258 ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${target.tx} ${target.ty}`}
                  fill="none"
                  stroke={isLit ? target.color : "#CBD5E1"}
                  strokeWidth={isLit ? "1.8" : "0.75"}
                  opacity={isLit ? 0.88 : 0.12}
                  className={isLit ? "animate-bus-pulse" : ""}
                />
              );
            })
          )}

          {/* 多股三次貝茲曲線：左欄 -> 匯流排 -> 中欄六大核心 -> 右欄 */}
          {[
            { id: "wp", d: "M 235 72 C 246 72, 248 65, 258 65", color: "#F59E0B", label: "" },
            { id: "gate", d: "M 235 160 C 246 160, 248 165, 258 165", color: "#FB7185", label: "規則黑名單 ➔ 攔截雜訊" },
            { id: "e01", d: "M 258 65 C 272 65, 275 88, 290 88", color: "#F59E0B", label: "實體萃取" },
            { id: "e02", d: "M 258 115 C 272 115, 275 118, 290 118", color: "#F59E0B", label: "Enum 鎖定" },
            { id: "e03", d: "M 258 165 C 272 165, 275 165, 290 165", color: "#F59E0B", label: "跨年聚類" },
            { id: "e04", d: "M 258 215 C 272 215, 275 210, 290 210", color: "#F59E0B", label: "脈絡關聯" },
            { id: "e05", d: "M 258 265 C 272 265, 275 245, 290 245", color: "#10B981", label: "評鑑尺規 ➔ 脈絡分流" },
            { id: "e06", d: "M 735 235 C 755 235, 760 245, 775 245", color: "#FB7185", label: "防幻覺紅線" },
            { id: "express", d: "M 735 110 C 755 110, 760 85, 775 85", color: "#10B981", label: "達標直通" },
            { id: "incubator", d: "M 735 170 C 755 170, 760 165, 775 165", color: "#F59E0B", label: "潛力主線" },
          ].map((curve) => {
            const isLit = focusNodeId === curve.id || activeSet.has(curve.id);
            return (
              <g key={curve.id}>
                <path
                  d={curve.d}
                  fill="none"
                  stroke={curve.color}
                  strokeWidth={isLit ? "2.6" : "1.2"}
                  opacity={isLit ? 0.92 : 0.15}
                  className={isLit ? "animate-bus-pulse" : ""}
                />
              </g>
            );
          })}
        </svg>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* 左欄｜資料擷取與淨化 */}
          <div className="lg:col-span-3 rounded-xl bg-white/[0.03] border border-white/10 p-3 flex flex-col justify-between gap-2">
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
          <div className="lg:col-span-6 rounded-xl bg-white/[0.03] border border-amber-500/25 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-amber-400">中欄｜六大語意精煉核心</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                有效語料 {stats.passedAi.toLocaleString()} 篇 ➔ 聚類收斂
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 my-auto">
              {SIX_ENGINES.map((id) => {
                const spec = NODE_SPECS[id];
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedNodeId(id)}
                    onMouseEnter={() => setHoveredNodeId(id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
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
          <div className="lg:col-span-3 rounded-xl bg-white/[0.03] border border-emerald-500/25 p-3 flex flex-col justify-between gap-2">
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
                <p className="text-xs font-semibold text-white">跨單位脈絡交流</p>
                <p className="text-[10px] text-slate-400 mt-0.5">政策參照與校史回溯</p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 緊湊底座狀態列｜MRV 雲端自動化 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        {(["ckpt", "gha", "pages"] as const).map((id) => {
          const spec = NODE_SPECS[id];
          return (
            <button key={id} onClick={() => setSelectedNodeId(id)} className={nodeCls(id, "border-sky-400/60")}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sky-200">{spec.title}</span>
                <span className="text-[10px] text-slate-400">{spec.sub}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 右下角步驟狀態字幕 */}
      <div className="flex justify-end">
        <span className="px-3.5 py-1.5 rounded-full bg-slate-900 border border-amber-500/40 text-xs sm:text-sm font-semibold text-amber-300">
          {activeSpec.title} 運作中
        </span>
      </div>

      {/* 整合底部：節點工程與 MRV 稽核規格抽屜 */}
      <motion.div
        key={activeSpec.id + mode}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-slate-900/95 border border-amber-500/35 p-4 space-y-3"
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
