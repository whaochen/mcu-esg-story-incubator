import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ExternalLink, ArrowLeft, Layers, Sparkles, Info } from "lucide-react";
import { fetchArticles } from "../lib/api";
import { buildSemanticClusters } from "../utils/semanticClustering";
import type { Article } from "../types";

const CAMPUS_FILTERS = ["全部校區", "台北", "桃園", "金門", "美國"] as const;

export function ArchivePage() {
  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const [q, setQ] = useState("");
  const [campusFilter, setCampusFilter] = useState("全部校區");
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);

  useEffect(() => {
    fetchArticles("", "").then(setAllArticles);
  }, []);

  // 預設隔離未納入雜訊，僅取 passed 語料進行語意叢集
  const passedArticles = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return allArticles.filter((a) => {
      if (a.filter_status !== "passed") return false;
      if (campusFilter !== "全部校區" && !(a.campus || "").toLowerCase().includes(campusFilter.toLowerCase())) {
        return false;
      }
      if (kw && !a.title.toLowerCase().includes(kw) && !(a.ai_summary || "").toLowerCase().includes(kw)) {
        return false;
      }
      return true;
    });
  }, [allArticles, q, campusFilter]);

  const clusters = useMemo(() => buildSemanticClusters(passedArticles), [passedArticles]);

  const activeCluster = useMemo(
    () => clusters.find((c) => c.id === selectedClusterId) ?? null,
    [clusters, selectedClusterId]
  );

  const mostArticlesCluster = clusters[0] ?? null;
  const highestMaturityCluster = useMemo(() => {
    if (clusters.length === 0) return null;
    return [...clusters].sort((a, b) => b.strengthScore - a.strengthScore)[0];
  }, [clusters]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 space-y-8">
      <div className="space-y-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-[#1F2937]">
          <ArrowLeft className="w-3.5 h-3.5" />
          返回時光星圖
        </Link>
        <h1 className="text-3xl font-serif font-semibold text-[#1F2937]">
          《銘傳一週》語料典藏館 · 語意叢集視圖
        </h1>
        <p className="text-sm text-stone-500">
          依據 GRI / STARS 雙軌指標、主題關鍵詞與校區特徵自動聚類，專注呈現已納入之永續語料。
        </p>
      </div>

      {/* 搜尋框與校區篩選 */}
      <div className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-stone-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋報導標題或 AI 摘要關鍵字..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#15803D]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CAMPUS_FILTERS.map((c) => (
            <button
              key={c}
              onClick={() => setCampusFilter(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                campusFilter === c
                  ? "bg-[#1F2937] text-white"
                  : "bg-[#FAF9F6] border border-stone-200 text-stone-600 hover:bg-stone-100"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* 語意主題叢集卡片網格 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-600 inline-flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#B45309]" />
            <span>已納入永續語意叢集（共 {passedArticles.length} 篇，點擊卡片展開原文列表）</span>
          </h2>
          {activeCluster && (
            <button
              onClick={() => setSelectedClusterId(null)}
              className="text-xs text-[#15803D] font-medium hover:underline"
            >
              收合叢集明細
            </button>
          )}
        </div>

        {/* 全寬脈絡完整度參考指標說明橫幅 */}
        <div className="rounded-2xl bg-amber-50/70 border border-amber-200/90 p-5 space-y-2">
          <div className="flex items-center gap-2 text-base font-bold text-[#1E293B]">
            <Info className="w-4 h-4 text-[#B45309] shrink-0" />
            <span>脈絡完整度參考指標說明（非統計檢定值或單位考核分數）</span>
          </div>
          <p className="text-base text-[#1E293B] leading-relaxed">
            本百分比綜合考量（1）跨年度延續性、（2）GRI / STARS 雙軌指標對齊度與（3）具體行動／實證紀實比重。篇數多代表語料涵蓋廣度高
            {mostArticlesCluster ? `（如目前「${mostArticlesCluster.name}」累計 ${mostArticlesCluster.articles.length} 篇）` : ""}
            ；篇數較少但主題高度聚焦、跨年連貫者
            {highestMaturityCluster ? `（如目前「${highestMaturityCluster.name}」達 ${highestMaturityCluster.strengthScore}%）` : ""}
            ，在單一主軸的成熟度參考值可能更高，僅供校務脈絡梳理與跨單位對話參考。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clusters.map((cl) => {
            const selected = selectedClusterId === cl.id;
            return (
              <button
                key={cl.id}
                onClick={() => setSelectedClusterId(selected ? null : cl.id)}
                className={`text-left rounded-2xl border p-5 transition-all flex flex-col justify-between space-y-4 ${
                  selected
                    ? "bg-white border-[#15803D] ring-2 ring-[#15803D]/20 shadow-md"
                    : "bg-white border-stone-200 hover:border-[#B45309]/60 shadow-xs"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#B45309] font-semibold">
                      {cl.yearStart} → {cl.yearEnd}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#15803D] font-medium">
                      {cl.articles.length} 篇
                    </span>
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-[#1F2937]">{cl.name}</h3>
                  <p className="text-xs text-stone-500 leading-relaxed">{cl.description}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-stone-100 w-full">
                  <div className="flex flex-wrap gap-1">
                    {cl.topCampuses.map((c) => (
                      <span key={c} className="px-2 py-0.5 rounded bg-stone-100 text-[11px] text-stone-700">
                        {c}
                      </span>
                    ))}
                    {cl.topTags.slice(0, 2).map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded bg-amber-50 text-[11px] text-[#B45309]">
                        {t}
                      </span>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-[#1E293B] mb-1.5">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                        脈絡完整度參考指標
                      </span>
                      <span className="font-mono text-base font-bold text-[#1E293B]">{cl.strengthScore}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                      <div className="h-full bg-[#15803D]" style={{ width: `${cl.strengthScore}%` }} />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 展開選定叢集的原始報導列表 */}
      {activeCluster && (
        <section className="rounded-2xl border border-[#15803D]/30 bg-white p-6 space-y-4 shadow-xs">
          <h3 className="text-lg font-serif font-semibold text-[#15803D]">
            「{activeCluster.name}」原始報導溯源列表（{activeCluster.articles.length} 篇）
          </h3>
          <div className="divide-y divide-stone-100">
            {activeCluster.articles.map((a) => (
              <article key={a.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>{a.published_at.slice(0, 10)} · {a.campus || "跨校區"}</span>
                  <a
                    href={a.wp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#15803D] hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    前往《銘傳一週》原文 <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <h4 className="text-base font-serif font-semibold text-[#1F2937]">{a.title}</h4>
                {a.ai_summary && <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{a.ai_summary}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
