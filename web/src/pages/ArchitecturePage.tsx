import { useEffect, useState } from "react";
import { Check, Copy, Database, Filter, Cpu, GitBranch, ShieldCheck, Ban } from "lucide-react";
import { MOCK_CONSTELLATIONS } from "../data/mockConstellations";
import { MasterArchitectureBlueprint } from "../components/MasterArchitectureBlueprint";
import { AiMethodologyMatrix } from "../components/AiMethodologyMatrix";

interface DryRunStats {
  corpusTotal: number;
  totalFetched: number;
  passedAi: number;
  storyCount: number;
  lastUpdated: string;
}

const PIPELINE_NODES = [
  {
    id: "wp-source",
    step: "01",
    title: "第一層｜資料擷取層",
    subtitle: "WP REST API ＋ 規則黑名單閘門",
    icon: Database,
    color: "#94A3B8",
    detail:
      "對接《銘傳一週》WP REST API（20,561 篇十年語料），免除易碎的 HTML 爬蟲，並以白名單分類與標題關鍵字黑名單閘門先行過濾放假、抽獎與例行公告，達成零 AI 成本排除雜訊。",
    specs: ["母體規模：20,561 篇十年紀實", "規則閘門：白名單分類 + 黑名單關鍵字", "強制欄位：post_id + wp_url + published_at"],
  },
  {
    id: "rule-gate",
    step: "02",
    title: "第二層｜儲存與向量索引層",
    subtitle: "checkpoint.jsonl ＋ 網址溯源 ＋ 向量索引",
    icon: Filter,
    color: "#64748B",
    detail:
      "每完成 50 篇文章即自動寫入結構化 checkpoint.jsonl 斷點存檔，完整保留原始 post_id 與永久網址（wp_url）溯源紀錄，並建立語意向量索引供後續跨年度聚類檢索。",
    specs: ["斷點續傳：每 50 篇存檔 checkpoint.jsonl", "100% 溯源：保留 post_id 與永久網址", "語意索引：Text Embedding 高維向量"],
  },
  {
    id: "ai-enum",
    step: "03",
    title: "第三層｜AI 語意分析與聚類層",
    subtitle: "整合六大受控 AI 引擎",
    icon: Cpu,
    color: "#F59E0B",
    detail:
      "整合六大受控 AI 引擎（NER 實體辨識、GRI/STARS 標準對齊、HDBSCAN 跨年聚類、知識圖譜、LLM-as-a-Judge 診斷評分、RAG 溯源生成），並以嚴格 Enum 字典鎖死標籤與 4.5 秒限速保護。",
    specs: ["限速保護：每次呼叫間隔 4.5 秒（429 退避 60 秒）", "標籤鎖死：GRI / STARS 嚴格 Enum 字典", "跨年聚類：篩出 >=3 年且 >=3 篇故事線"],
  },
  {
    id: "mrv-deploy",
    step: "04",
    title: "第四層｜應用與人機協作層",
    subtitle: "GitHub Actions ➔ Pages ➔ 孵化室",
    icon: GitBranch,
    color: "#10B981",
    detail:
      "GitHub Actions 每日台灣時間凌晨 02:00 自動增量同步，透過 Cloudflare Pages 靜態發布至「免孵直通車」與「故事孵化室」，由校內顧問與系所進行 Human-in-the-Loop 人工補件與簽核。",
    specs: ["每日排程：GitHub Actions (cron 0 18 * * *)", "靜態發布：Cloudflare Pages 零月費架構", "人機協作：人工核對與紅線簽核後破殼離巢"],
  },
] as const;

const AI_METHODOLOGIES = [
  {
    num: "01",
    title: "拆解文章｜資訊擷取與命名實體辨識（NER / Structured Extraction）",
    desc: "從非結構化新聞稿抽取關鍵人物（老師／學生）、合作對象（社區／企業）、校區與量化數據，將文章轉為可檢索結構化欄位。",
  },
  {
    num: "02",
    title: "標準對齊｜少樣本分類與語意映射（Few-Shot Classification）",
    desc: "透過精準 Prompt 讓 LLM 讀懂 GRI 準則與 AASHE STARS 條文定義，直接對齊國際永續指標。",
  },
  {
    num: "03",
    title: "跨年連線｜語意向量空間與密度聚類（Embeddings + HDBSCAN）",
    desc: "將文章轉為高維向量，自動把不同年份、換過計畫名稱但本質相同的行動聚成時間軸，突破傳統關鍵字搜尋盲點。",
  },
  {
    num: "04",
    title: "追蹤傳承｜輕量知識圖譜與實體關聯（Knowledge Graph / Entity Linking）",
    desc: "串聯「人、系所、社區、年份」關係網，挖出跨屆傳承與跨系擴散的組織脈絡。",
  },
  {
    num: "05",
    title: "診斷評分｜AI 評審與缺口分析（LLM-as-a-Judge & Gap Analysis）",
    desc: "導入《五維評分表》由 AI 初評並精準指出缺衝突、缺數據之處，自動生成補訪問題清單。",
  },
  {
    num: "06",
    title: "溯源撰稿｜檢索增強生成與防幻覺溯源（RAG / Grounded Generation）",
    desc: "強制規定草稿僅能依據歷年新聞與訪談紀錄撰寫，關鍵事實必附原始網址引註，杜絕漂綠並滿足 MRV 鐵律。",
  },
] as const;

const STANDARD_CITATION = `本年度永續報告書之故事素材盤點，係導入「銘傳大學永續故事孵化器」進行系統化語料探勘。該方法學以《銘傳一週》過去十年累計逾兩萬篇公開紀實為唯一語料源頭，透過規則過濾與受控人工智慧雙軌貼標（嚴格對齊 GRI 準則與 AASHE STARS 評鑑指標），將散落於台北、桃園、金門與美國分校的跨年度行動串聯為具時間縱深之永續故事線。所有故事節點均保留原始報導永久網址以符合 MRV（可量測、可報告、可查證）原則，並經由校內永續發展辦公室與相關單位人工查證核定後始得收錄，確保報告書內容之真實性、可追溯性與治理嚴謹度。`;

export function ArchitecturePage() {
  const [stats, setStats] = useState<DryRunStats>({
    corpusTotal: 20561,
    totalFetched: 50,
    passedAi: 48,
    storyCount: MOCK_CONSTELLATIONS.length,
    lastUpdated: "2026-12-03",
  });
  const [selectedNodeId, setSelectedNodeId] = useState<string>("ai-enum");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/dry_run_50.json")
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{
              corpus_total?: number;
              total_fetched?: number;
              passed_ai?: number;
              stories?: unknown[];
              articles?: Array<{ published_at?: string }>;
            }>)
          : null
      )
      .then((data) => {
        if (!data) return;
        const dates = (data.articles ?? [])
          .map((a) => a.published_at?.slice(0, 10) || "")
          .filter(Boolean)
          .sort();
        const latest = dates.length > 0 ? dates[dates.length - 1] : "2026-12-03";
        setStats({
          corpusTotal: data.corpus_total ?? 20561,
          totalFetched: data.total_fetched ?? data.articles?.length ?? 50,
          passedAi: data.passed_ai ?? 48,
          storyCount: data.stories && data.stories.length > 0 ? data.stories.length : MOCK_CONSTELLATIONS.length,
          lastUpdated: latest,
        });
      })
      .catch(() => {});
  }, []);

  const activeNode = PIPELINE_NODES.find((n) => n.id === selectedNodeId) ?? PIPELINE_NODES[2];

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(STANDARD_CITATION);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* 上半部（深墨藍 #0B1120 畫布）：即時語料蒸餾漏斗 + 動態 SVG 資料流 */}
      <section className="bg-[#0B1120] text-[#F8FAFC] pt-20 pb-20 px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-3 max-w-3xl">
            <span className="text-xs font-medium tracking-widest uppercase text-[#10B981]">
              Architecture & MRV Disclosure
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold">
              系統架構與 MRV 治理白皮書
            </h1>
            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              完整公開「銘傳大學永續故事孵化器」如何將兩萬篇校園紀實蒸餾為可查證、可報告的永續故事線，並透過人機協作確保零幻覺。
            </p>
          </div>

          {/* 全鏈路工程與 MRV 稽核全景圖 */}
          <MasterArchitectureBlueprint />

          {/* 即時 KPI 轉換條 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "母體總量", value: `${stats.corpusTotal.toLocaleString()} 篇`, sub: "啟動基數 20,561 篇 + 持續新增報導" },
              { label: "已盤點篇數", value: `${stats.totalFetched} 篇`, sub: `更新至 ${stats.lastUpdated}` },
              { label: "有效永續語料", value: `${stats.passedAi} 篇`, sub: "通過雙軌指標對齊" },
              { label: "已成形跨年度故事線", value: `${stats.storyCount} 條`, sub: "可核對離巢或補件" },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl bg-white/5 border border-white/10 p-5">
                <p className="text-xs text-[#94A3B8]">{kpi.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{kpi.value}</p>
                <p className="text-[11px] text-amber-400/90 mt-1">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* 互動式動態 SVG 資料流（桌機橫向 / 手機可點擊節點） */}
          <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-6 space-y-6">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>互動式語料蒸餾管線（點擊任一節點檢視工程與稽核規格）</span>
              <span className="hidden sm:inline text-amber-400">金色：有效語料 ｜ 灰色：規則排除</span>
            </div>

            {/* 橫向貝茲曲線與粒子動畫 */}
            <div className="hidden md:block w-full">
              <svg viewBox="0 0 900 170" className="w-full h-40">
                {/* 主幹貝茲曲線 */}
                <path id="mainFlow" d="M 60 70 C 200 70, 260 70, 440 70 C 600 70, 680 70, 840 70" fill="none" stroke="rgba(245,158,11,0.3)" strokeWidth="2.5" />
                {/* 雜訊分流向下曲線 */}
                <path id="noiseFlow" d="M 280 70 C 310 70, 320 135, 360 145" fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" strokeDasharray="4 4" />
                <text x="370" y="150" fill="#64748B" fontSize="11">零 AI 成本排除槽（放假/抽獎/公告）</text>

                {/* 金色有效粒子 */}
                {[0, 1.2, 2.4].map((begin) => (
                  <circle key={begin} r="4.5" fill="#F59E0B">
                    <animateMotion dur="3.6s" begin={`${begin}s`} repeatCount="indefinite">
                      <mpath href="#mainFlow" />
                    </animateMotion>
                  </circle>
                ))}

                {/* 灰色雜訊粒子 */}
                {[0.5, 2.0].map((begin) => (
                  <circle key={begin} r="3.5" fill="#64748B">
                    <animateMotion dur="2.2s" begin={`${begin}s`} repeatCount="indefinite">
                      <mpath href="#noiseFlow" />
                    </animateMotion>
                  </circle>
                ))}
              </svg>
            </div>

            {/* 四階段可點擊節點 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {PIPELINE_NODES.map((node) => {
                const Icon = node.icon;
                const active = selectedNodeId === node.id;
                return (
                  <button
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`text-left rounded-xl p-4 border transition-all ${
                      active
                        ? "bg-white/10 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                        : "bg-white/5 border-white/10 hover:border-white/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-amber-400">{node.step}</span>
                      <Icon className="w-4 h-4 text-slate-300" />
                    </div>
                    <h3 className="text-sm font-semibold text-white mt-2">{node.title}</h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{node.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* Node Inspector 展開區 */}
            <div className="rounded-xl bg-[#0B1120] border border-amber-500/30 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-amber-400">
                  節點稽核說明：{activeNode.step} {activeNode.title}
                </h4>
                <span className="text-xs text-slate-400">{activeNode.subtitle}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{activeNode.detail}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {activeNode.specs.map((sp) => (
                  <span key={sp} className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-[11px] text-slate-300">
                    {sp}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 下半部（平滑過渡至暖白紙張 #FAF9F6）：顧問級白皮書與報告書引用 */}
      <section
        className="text-[#1F2937] py-20 px-6"
        style={{ background: "linear-gradient(180deg, #0B1120 0%, #FAF9F6 12%, #FAF9F6 100%)" }}
      >
        <div className="max-w-5xl mx-auto space-y-16 pt-8">
          {/* 立論基礎與系統開發基準紀錄 */}
          <div className="bg-white rounded-2xl border border-stone-200 p-8 shadow-xs space-y-4">
            <h2 className="text-2xl font-serif font-semibold">立論基礎：為何從《銘傳一週》出發？</h2>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              銘傳大學長期在各校區推動減碳校園、地方創生與國際共融，但過去永續報告書編製常面臨「資料分散於各處室、年底催繳耗時」的痛點。事實上，<strong>「銘傳一直都在做，只是還沒被串起來。」</strong>以《銘傳一週》十年公開紀實為唯一語料源頭，能直接把真實發生過的行動轉化為可追溯的永續證據鏈。
            </p>
            <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <span className="font-semibold text-[#15803D]">系統建置與基準起算時間：</span>
                <span className="text-[#4B5563]">2026 年 12 月（孵化器啟動基準點）</span>
              </div>
              <div>
                <span className="font-semibold text-[#B45309]">起始母體基數與動態成長口徑：</span>
                <span className="text-[#4B5563]">
                  以建置時《銘傳一週》十年紀實總量 <strong>20,561 篇</strong> 作為歷史基準錨點，此後隨新刊報導與每日凌晨 02:00 自動排程動態累計（目前動態總量為 <strong>{stats.corpusTotal.toLocaleString()} 篇</strong>）。
                </span>
              </div>
            </div>
          </div>

          {/* 六大 AI 核心方法學與工程價值矩陣 */}
          <AiMethodologyMatrix />

          {/* MRV 原則落地對照表 */}
          <div className="space-y-4">
            <h2 className="text-2xl font-serif font-semibold">MRV 原則落地對照表</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  title: "Measurable（可量測）",
                  desc: "每篇文章與故事線皆以五維成熟度與溫度計（36°C ➔ 40°C）量化評估，並自動診斷缺少的量化數據（如用電度數、參與人次）。",
                },
                {
                  title: "Reportable（可報告）",
                  desc: "透過嚴格 Enum 字典鎖死 GRI 準則與 AASHE STARS 指標，匯出即可直接對齊永續報告書專章與國際評鑑格式。",
                },
                {
                  title: "Verifiable（可查證）",
                  desc: "100% 強制綁定《銘傳一週》原始永久網址（wp_url），並落實 Human-in-the-Loop（人機協作），須經人工核對後始得破殼離巢。",
                },
              ].map((item) => (
                <div key={item.title} className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-2">
                  <h3 className="font-semibold text-base text-[#15803D]">{item.title}</h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* AI 治理與防幻覺紅線 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-emerald-200 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#15803D] font-semibold">
                <ShieldCheck className="w-5 h-5" />
                <h3>AI 負責的工作</h3>
              </div>
              <ul className="list-disc pl-5 text-sm text-[#4B5563] space-y-1.5">
                <li>從兩萬篇語料中挖掘跨年度永續主題與時間軸脈絡</li>
                <li>依據鎖死字典進行 GRI 與 AASHE STARS 雙軌初篩貼標</li>
                <li>診斷故事線尚缺的 MRV 佐證數據與建議補訪問題</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-amber-200 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#B45309] font-semibold">
                <Ban className="w-5 h-5" />
                <h3>AI 嚴格禁止的行為</h3>
              </div>
              <ul className="list-disc pl-5 text-sm text-[#4B5563] space-y-1.5">
                <li>禁止自由發明或簡寫任何 GRI / STARS 指標標籤</li>
                <li>禁止捏造原文未提及之量化數據、減碳量或師生感言</li>
                <li>不具備最終核定權，嚴禁繞過人工查證直接發布</li>
              </ul>
            </div>
          </div>

          {/* 永續報告書標準引用卡片 */}
          <div className="bg-white rounded-2xl border-2 border-[#15803D]/30 p-8 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-[#15803D] uppercase tracking-wider">
                  永續報告書標準引用卡片
                </span>
                <h3 className="text-lg font-serif font-semibold mt-0.5">
                  〈編製原則與創新方法〉建議敘述
                </h3>
              </div>
              <button
                onClick={handleCopyCitation}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "已複製至剪貼簿" : "一鍵複製"}</span>
              </button>
            </div>
            <p className="text-sm text-[#4B5563] leading-relaxed bg-[#FAF9F6] p-5 rounded-xl border border-stone-200">
              {STANDARD_CITATION}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
