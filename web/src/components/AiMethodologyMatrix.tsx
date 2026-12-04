import { motion } from "framer-motion";

const CARDS = [
  {
    num: "01",
    title: "拆解文章｜資訊擷取與命名實體辨識（NER / Structured Extraction）",
    tech: "從非結構化的新聞稿裡，精準抽取出「關鍵人物（老師／學生）、合作對象（社區／企業）、校區、量化數據」。",
    value: "把文章變成可檢索的結構化欄位，才能知道誰帶了這件事十年、累計影響了多少人。",
    guard: "Schema 強制型別鎖定",
  },
  {
    num: "02",
    title: "標準對齊｜少樣本分類與語意映射（Few-Shot Classification）",
    tech: "教 AI 讀懂 GRI 準則與 AASHE STARS 條文定義，自動判斷每篇報導屬於哪一項國際永續指標。",
    value: "過去需要標記幾千筆資料才能訓練傳統分類模型；現在用 LLM 搭配精準 Prompt 就能直接對齊國際標準。",
    guard: "鎖死標準字典，禁止自創指標",
  },
  {
    num: "03",
    title: "跨年連線｜語意向量空間與密度聚類（Embeddings + HDBSCAN）",
    tech: "將文章轉為高維向量，把「不同年份、甚至換了計畫名稱，但本質在做同一件事」的報導自動聚成時間軸。",
    value: "解決傳統關鍵字搜尋找不到「演化脈絡」的盲點。",
    guard: "高維語意聚類，突破關鍵字盲點",
  },
  {
    num: "04",
    title: "追蹤傳承｜輕量知識圖譜與實體關聯（Knowledge Graph / Entity Linking）",
    tech: "把「人、系所、社區、年份」連成關係網。例如自動發現某位老師連續 6 年都跟同一個龜山社區合作，或某個行動從 A 系擴散到 B 院。",
    value: "這是挖出「內化習慣」與「跨屆傳承」的真正利器，能看見單純看文章看不出的組織脈絡。",
    guard: "Entity Linking 跨屆組織脈絡",
  },
  {
    num: "05",
    title: "診斷評分｜AI 評審與缺口分析（LLM-as-a-Judge & Gap Analysis）",
    tech: "把定好的《五維評分表》寫進系統，讓 AI 先行初評分數，並精準指出「這條故事線缺衝突、缺數據」，自動生成補訪問題清單。",
    value: "讓 AI 不只會「找資料」，還會「幫顧問做診斷」，大幅縮短與校內老師訪談前的準備時間。",
    guard: "五維量表初評 ＋ 自動生成補訪清單",
  },
  {
    num: "06",
    title: "溯源撰稿｜檢索增強生成與防幻覺溯源（RAG / Grounded Generation）",
    tech: "撰寫故事提案包或報告書草稿時，強制規定 AI 只能根據撈出來的歷年新聞與訪談紀錄寫作，且每一句關鍵事實都必須附上原始網址引註。",
    value: "徹底杜絕 AI 瞎編數據或過度美化（漂綠），滿足永續報告書第三方查證的 MRV 鐵律。",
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
