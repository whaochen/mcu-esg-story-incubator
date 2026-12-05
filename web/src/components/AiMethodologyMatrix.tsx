import { motion } from "framer-motion";

const CARDS = [
  {
    num: "01",
    title: "01 校務實體與單位辨識",
    tech: "透過受控 Prompt 從非結構化校刊報導中，萃取出推動單位、所屬校區、利害關係人與行動年份。",
    value: "打破資訊孤島，將散落在兩萬多篇線性新聞裡的各處室與分部足跡重新歸戶，不讓長期深耕被埋沒。",
    guard: "Schema 強制型別鎖定",
  },
  {
    num: "02",
    title: "02 雙軌指標嚴格字典鎖定",
    tech: "導入受控 Enum 字典（對齊 GRI 與 AASHE STARS），強制模型只能從標準代碼中映射，杜絕自由發揮。",
    value: "確保跨年口徑一致，讓 2016 年與 2026 年的報導能用同一套標準對話，建立可比對的校務共通語言。",
    guard: "鎖死標準字典，禁止自創指標",
  },
  {
    num: "03",
    title: "03 跨年度主題語意聚類",
    tech: "依「主責單位 × 雙軌指標 × 核心主題」進行多維度交集聚類，將不同年度的單點報導自動串接為連續時間軸。",
    value: "看見政策演進軌跡，把原本「先到先上、各自獨立」的單點新聞，還原成看得見起點、轉折與深耕脈絡的校務故事。",
    guard: "多維度交集聚類，突破關鍵字盲點",
  },
  {
    num: "04",
    title: "04 跨單位與時間軸關聯網絡",
    tech: "建立「主題—單位—年份—原文」四維度結構化關聯索引（JSON），完整保留同一脈絡下的跨處室協作軌跡。",
    value: "促進跨單位對話，讓永續處能拿著現成的歷史時間軸，與相關單位展開有憑有據的交流與脈絡共創。",
    guard: "四維度結構化關聯索引",
  },
  {
    num: "05",
    title: "05 可調式熟成評鑑尺規",
    tech: "採「規則與資料分離（story_criteria.json）」，依時間跨度、報導密度與實證具體度自動分流「直通車」與「孵化室」。",
    value: "治理標準公開透明，門檻參數可檢視、可調整，一旦高層與各單位達成共識修改參數，全站分類一鍵重算更新。",
    guard: "Governance-as-Config 透明治理",
  },
  {
    num: "06",
    title: "06 原文溯源與防幻覺鎖定",
    tech: "強制每段脈絡摘要與時間軸節點皆綁定《銘傳一週》原始報導 ID、日期與外部連結，拒絕無根據的腦補推論。",
    value: "建立高層信任底線，每一條線索都「句句有出處、篇篇可回查」，成為經得起檢驗的校史與政策溝通底座。",
    guard: "100% 原始網址引註，零幻覺 MRV 鐵律",
  },
] as const;

function EngineeringInspector({ num }: { num: string }) {
  if (num === "01") {
    return (
      <div className="h-[190px] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] items-center">
        <div className="relative rounded-lg bg-white/5 border border-white/10 p-3 text-slate-300 leading-relaxed overflow-hidden">
          <motion.div
            animate={{ x: ["-10%", "110%"] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "linear" }}
            className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-amber-400/25 to-transparent pointer-events-none"
          />
          「林教授帶領桃園校區學生連續 6 年深入龜山社區，累計服務 320 人次。」
        </div>
        <pre className="rounded-lg bg-slate-950 border border-amber-500/30 p-2.5 text-[10px] font-mono text-amber-300 leading-snug overflow-x-auto">
{`{
  "actor": "林教授",
  "partner": "龜山社區",
  "campus": "桃園校區",
  "metric": "累計 6 年 / 320 人次"
}`}
        </pre>
      </div>
    );
  }

  if (num === "02") {
    return (
      <div className="h-[190px] p-4 flex flex-col justify-center gap-3 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10 text-slate-300">
            Prompt 語意映射
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[10px]">
            ● ENUM LOCKED
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-slate-200">
            <span className="font-mono">GRI 413-1 (當地社區)</span>
            <span className="text-emerald-400 font-mono">94%</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: "94%" }}
              transition={{ duration: 1.2 }}
              className="h-full bg-emerald-400"
            />
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-mono">STARS EN-10</span>
            <span className="text-amber-400 font-mono">89%</span>
          </div>
        </div>
      </div>
    );
  }

  if (num === "03") {
    return (
      <div className="h-[190px] p-4 flex flex-col items-center justify-center gap-3 text-[11px]">
        <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-center gap-2">
          {["2018 社區服務", "2021 地方創生", "2025 USR 永續"].map((tag, i) => (
            <motion.span
              key={tag}
              animate={{ scale: [0.96, 1.03, 0.96] }}
              transition={{ duration: 2.4, delay: i * 0.3, repeat: Infinity }}
              className="px-2.5 py-1 rounded-full bg-slate-900 border border-amber-400/60 text-amber-200 font-mono text-[10px]"
            >
              {tag}
            </motion.span>
          ))}
        </div>
        <p className="font-mono text-emerald-400 text-[11px]">
          Cosine Sim: 0.86 ➔ 串聯為同一演化時間軸
        </p>
      </div>
    );
  }

  if (num === "04") {
    return (
      <div className="h-[190px] p-4 flex flex-col justify-center gap-3 text-[11px] font-mono">
        <div className="rounded-lg bg-slate-950 border border-amber-500/30 px-3 py-2 text-amber-200 flex items-center justify-between">
          <span>[教師節點] ──(連續 6 年)──▶ [龜山社區]</span>
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
        </div>
        <div className="rounded-lg bg-slate-950 border border-emerald-500/30 px-3 py-2 text-emerald-300 flex items-center justify-between">
          <span>[A 系] ──(跨院擴散)──▶ [B 院]</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </div>
      </div>
    );
  }

  if (num === "05") {
    const dims = [
      { label: "跨年延續", val: 92, warn: false },
      { label: "標準對齊", val: 88, warn: false },
      { label: "組織內化", val: 85, warn: false },
      { label: "量化證據", val: 45, warn: true },
      { label: "衝突張力", val: 40, warn: true },
    ];
    return (
      <div className="h-[190px] p-3.5 flex flex-col justify-between text-[10px]">
        <div className="space-y-1.5">
          {dims.map((d) => (
            <div key={d.label} className="flex items-center gap-2">
              <span className="w-14 text-slate-300 shrink-0">{d.label}</span>
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${d.warn ? "bg-amber-400" : "bg-emerald-400"}`}
                  style={{ width: `${d.val}%` }}
                />
              </div>
              <span className={`w-7 text-right font-mono ${d.warn ? "text-amber-400" : "text-emerald-400"}`}>
                {d.val}
              </span>
            </div>
          ))}
        </div>
        <div className="rounded bg-amber-500/15 border border-amber-400/40 px-2.5 py-1.5 text-amber-200 truncate">
          🤖 建議補訪題：「請問這 6 年推動過程曾遇過哪些阻力？」
        </div>
      </div>
    );
  }

  return (
    <div className="h-[190px] p-4 flex flex-col justify-center gap-2.5 text-[11px]">
      <div className="rounded-lg bg-white/5 border border-emerald-500/30 p-2.5 flex items-center justify-between gap-2">
        <span className="text-slate-200">桃園校區二期光電累計減碳 380 公噸。</span>
        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-mono text-[10px] shrink-0">
          [✓ 溯源 post_id #18492]
        </span>
      </div>
      <div className="rounded-lg bg-rose-950/30 border border-rose-500/40 p-2.5 flex items-center justify-between gap-2">
        <span className="text-slate-400 line-through">全校師生滿意度高達 99.9%。</span>
        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/50 font-mono text-[10px] shrink-0">
          [✕ 無來源攔截 / 防漂綠]
        </span>
      </div>
    </div>
  );
}

export function AiMethodologyMatrix() {
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <span className="text-xs font-medium text-[#B45309] uppercase tracking-wider">
          AI Methodologies
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1F2937]">
          六大 AI 核心方法學與工程價值矩陣
        </h2>

        <blockquote className="rounded-2xl bg-white border-l-4 border-[#B45309] p-6 shadow-xs space-y-2">
          <p className="text-lg sm:text-xl font-serif font-semibold text-[#1F2937]">
            「單一行為只能算是優秀，內化成習慣才能卓越。」
          </p>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            《銘傳一週》十年來用心紀錄超過 20,561 篇校園行動；孵化器透過以下六大引擎，將零散的優秀行為，提煉為經得起查證的「跨屆傳承」與「內化習慣」。
          </p>
        </blockquote>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CARDS.map((card, idx) => (
          <motion.article
            key={card.num}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: "spring", stiffness: 120, damping: 18, delay: idx * 0.06 }}
            whileHover={{ y: -3 }}
            className="group rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs hover:border-[#B45309]/70 hover:shadow-md transition-all flex flex-col"
          >
            {/* 第一層：深色微終端視窗 */}
            <div className="bg-[#0B1120] border-b border-slate-800">
              <div className="px-4 pt-2.5 flex items-center justify-between text-[10px] font-mono text-amber-400">
                <span>LIVE INSPECTOR · ENGINE {card.num}</span>
                <span className="text-emerald-400">● RUNNING</span>
              </div>
              <EngineeringInspector num={card.num} />
            </div>

            {/* 第二層：核心論述 */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h3 className="font-semibold text-base text-[#1F2937] leading-snug">{card.title}</h3>
                <p className="text-sm text-[#4B5563] leading-relaxed">{card.tech}</p>
              </div>
              <div className="rounded-xl border-l-4 border-[#B45309] bg-amber-50/60 p-3.5 text-xs sm:text-sm text-[#1F2937] leading-relaxed">
                <span className="font-semibold text-[#B45309]">核心價值：</span>
                {card.value}
              </div>
            </div>

            {/* 第三層：底部工程防呆條 */}
            <div className="px-6 py-2.5 bg-stone-50 border-t border-stone-200 text-[11px] font-mono text-stone-600 flex items-center justify-between">
              <span>工程防呆</span>
              <span className="text-[#15803D] font-semibold">{card.guard}</span>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}
