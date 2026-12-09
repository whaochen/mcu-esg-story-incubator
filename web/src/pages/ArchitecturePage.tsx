import { useEffect, useState } from "react";
import { Check, Copy, ShieldCheck, Ban } from "lucide-react";
import { MOCK_CONSTELLATIONS, type ConstellationStory } from "../data/mockConstellations";
import { computeCuratedMenu, type RawDryRunArticle } from "../utils/dynamicClusterer";
import { MasterArchitectureBlueprint, type BlueprintStats } from "../components/MasterArchitectureBlueprint";
import { DEFAULT_CRITERIA, type StoryCriteria } from "../components/CriteriaSummaryCard";
import { AiMethodologyMatrix } from "../components/AiMethodologyMatrix";

const STANDARD_CITATION = `本年度永續報告書之故事素材盤點，係導入「銘傳大學永續故事孵化器」進行系統化語料探勘。該方法學以《銘傳一週》過去十年累計逾兩萬篇公開紀實為唯一語料源頭，透過規則過濾與受控人工智慧雙軌貼標（嚴格對齊 GRI 準則與 AASHE STARS 評鑑指標），將散落於台北、桃園、金門與美國分校的跨年度行動串聯為具時間縱深之永續故事線。所有故事節點均保留原始報導永久網址以符合 MRV（可量測、可報告、可查證）原則，並經由校內永續發展辦公室與相關單位人工查證核定後始得收錄，確保報告書內容之真實性、可追溯性與治理嚴謹度。`;

export function ArchitecturePage() {
  const [stats, setStats] = useState<BlueprintStats>({
    corpusTotal: 20561,
    totalFetched: 50,
    passedAi: 48,
    excludedCount: 2,
    matureCount: MOCK_CONSTELLATIONS.filter((s) => s.track === "express").length,
    incubatingCount: MOCK_CONSTELLATIONS.filter((s) => s.track === "incubating").length,
    lastUpdated: "2026-12-03",
    criteria: DEFAULT_CRITERIA,
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/dry_run_50.json")
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{
              corpus_total?: number;
              total_fetched?: number;
              passed_ai?: number;
              criteria?: StoryCriteria;
              stories?: ConstellationStory[];
              articles?: RawDryRunArticle[];
            }>)
          : null
      )
      .then((data) => {
        if (!data) return;
        const articles = data.articles ?? [];
        const dates = articles.map((a) => a.published_at?.slice(0, 10) || "").filter(Boolean).sort();
        const latest = dates.length > 0 ? dates[dates.length - 1] : "2026-12-03";
        const totalFetched = data.total_fetched ?? articles.length ?? 50;
        const passedAi = data.passed_ai ?? 48;
        const excludedCount = Math.max(0, totalFetched - passedAi);
        const curated = articles.length > 0 ? computeCuratedMenu(articles, "flagship") : [];
        const stories = curated.length > 0 ? curated : data.stories && data.stories.length > 0 ? data.stories : MOCK_CONSTELLATIONS;
        const matureCount = stories.filter((s) => s.track === "express" || s.status === "mature").length;
        const incubatingCount = stories.filter((s) => s.track === "incubating" || s.status === "incubating").length;

        setStats({
          corpusTotal: data.corpus_total ?? 20561,
          totalFetched,
          passedAi,
          excludedCount,
          matureCount,
          incubatingCount,
          lastUpdated: latest,
          criteria: data.criteria ?? DEFAULT_CRITERIA,
        });
      })
      .catch(() => {});
  }, []);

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
      {/* 上半部（深墨藍 #0B1120 畫布）：唯一旗艦級互動全景圖 + 即時 KPI 轉換條 */}
      <section className="bg-[#0B1120] text-[#F8FAFC] pt-20 pb-20 px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="space-y-3 max-w-3xl">
            <span className="text-xs font-medium tracking-widest uppercase text-[#10B981]">
              Architecture & MRV Disclosure
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold">
              語料淘金與校務脈絡動態全景圖
            </h1>
            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              呈現《銘傳一週》兩萬多篇校刊紀實如何經由規則淘洗、語意聚類與跨年串聯，成為永續處與各校務單位對話的脈絡地圖。
            </p>
          </div>

          {/* 即時 KPI 轉換條 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "母體總量", value: `${stats.corpusTotal.toLocaleString()} 篇`, sub: "啟動基數 20,561 篇 + 持續新增報導" },
              { label: "已盤點篇數", value: `${stats.totalFetched.toLocaleString()} 篇`, sub: `白名單核心分類｜更新至 ${stats.lastUpdated}` },
              { label: "有效永續語料", value: `${stats.passedAi.toLocaleString()} 篇`, sub: "通過雙軌指標對齊" },
              { label: "已成形跨年度故事線", value: `${stats.matureCount + stats.incubatingCount} 條`, sub: `直通車 ${stats.matureCount} ｜ 孵化室 ${stats.incubatingCount}` },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl bg-white/5 border border-white/10 p-5">
                <p className="text-xs text-[#94A3B8]">{kpi.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{kpi.value}</p>
                <p className="text-[11px] text-amber-400/90 mt-1">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* MRV 母體帳目透明揭露條 */}
          <div className="rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 flex flex-col gap-1.5 text-xs text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <strong className="text-slate-200">MRV 完整漏斗帳目核對：</strong>
              <span>母體總量 <strong className="text-white">{stats.corpusTotal.toLocaleString()}</strong> 篇</span>
              <span className="text-slate-500">➔</span>
              <span>略過非白名單分類 <strong className="text-slate-300">{Math.max(0, stats.corpusTotal - stats.totalFetched).toLocaleString()}</strong> 篇</span>
              <span className="text-slate-500">➔</span>
              <span>進入盤點 <strong className="text-amber-300">{stats.totalFetched.toLocaleString()}</strong> 篇</span>
              <span className="text-slate-500">➔</span>
              <span>攔截無涉永續雜訊 <strong className="text-rose-300">{Math.max(0, stats.totalFetched - stats.passedAi).toLocaleString()}</strong> 篇</span>
              <span className="text-slate-500">➔</span>
              <span>有效永續語料 <strong className="text-emerald-400">{stats.passedAi.toLocaleString()}</strong> 篇</span>
            </div>
            <p className="text-[11px] text-slate-400">
              註：非白名單分類（純行政公告、英語新聞、一般活動剪影等）不納入 AI 盤點；若母體因新行政公告增加，該項排除數將同步跳動，確保全鏈路數字零誤差。
            </p>
          </div>

          {/* 唯一整合版：語料淘金與校務脈絡動態全景圖 */}
          <MasterArchitectureBlueprint stats={stats} />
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

          {/* 脈絡成熟度參考指標說明 */}
          <div className="bg-white rounded-2xl border border-stone-200 p-7 shadow-xs space-y-3">
            <h2 className="text-xl font-serif font-semibold text-[#1F2937]">
              「脈絡完整度／成熟度參考指標」定義與判讀方式
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              語意叢集卡片中的百分比為「脈絡完整度參考指標」，綜合考量<strong>（1）跨年度延續性</strong>、<strong>（2）GRI / STARS 指標對齊度</strong>與<strong>（3）具體行動／實證紀實比重</strong>。篇數多代表語料廣度高；而主題聚焦且連貫度高者（例如篇數較少但高度集中的主題），其成熟度參考值亦可能較高。<strong>本指標僅供脈絡梳理與溝通參考，非統計檢定值或單位考核分數。</strong>
            </p>
          </div>

          {/* MRV 原則落地對照表 */}
          <div className="space-y-4">
            <h2 className="text-2xl font-serif font-semibold">MRV 原則落地對照表</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  title: "Measurable（可量測）",
                  desc: "每篇文章與故事線皆以量化指標與時間跨度評估，並自動標註脈絡延伸觀察點（如用電度數、參與人次）。",
                },
                {
                  title: "Reportable（可報告）",
                  desc: "透過嚴格 Enum 字典鎖死 GRI 準則與 AASHE STARS 指標，匯出即可直接對齊永續報告書專章與國際評鑑格式。",
                },
                {
                  title: "Verifiable（可查證）",
                  desc: "100% 強制綁定《銘傳一週》原始永久網址（wp_url），並落實 Human-in-the-Loop（人機協作），須經人工核對後始得收錄。",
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
                <li>整理故事線的脈絡延伸觀察點，協助顧問與系所對話</li>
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
