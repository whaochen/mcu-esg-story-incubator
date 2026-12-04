import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ExternalLink, ArrowLeft } from "lucide-react";
import { fetchArticles } from "../lib/api";
import type { Article } from "../types";

export function ArchivePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [q, setQ] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const loadArticles = () => {
    fetchArticles(q, filterStatus).then(setArticles);
  };

  useEffect(() => {
    loadArticles();
  }, [filterStatus]);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-8">
      <div className="space-y-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-[#1F2937]">
          <ArrowLeft className="w-3.5 h-3.5" />
          返回時光星圖
        </Link>
        <h1 className="text-3xl font-serif font-semibold text-[#1F2937]">《銘傳一週》語料典藏館</h1>
        <p className="text-sm text-stone-500">
          收錄經雙軌指標對齊之校園永續報導，每筆皆保留原始官網溯源連結。
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-stone-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadArticles()}
            placeholder="搜尋報導標題或永續摘要關鍵字..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#15803D]"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm"
        >
          <option value="">全部收錄狀態</option>
          <option value="passed">已納入永續星群</option>
          <option value="excluded_rule">一般校園公告（未納入）</option>
          <option value="excluded_ai">非永續主題（未納入）</option>
        </select>
        <button
          onClick={loadArticles}
          className="px-5 py-2.5 rounded-xl bg-[#1F2937] text-white text-sm font-medium hover:bg-stone-800"
        >
          搜尋
        </button>
      </div>

      <div className="space-y-4">
        {articles.map((a) => (
          <article
            key={a.id}
            className="rounded-2xl border border-stone-200 bg-white p-6 space-y-2 shadow-xs"
          >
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
            <h2 className="text-lg font-serif font-semibold text-[#1F2937]">{a.title}</h2>
            {a.ai_summary && <p className="text-sm text-stone-600 leading-relaxed">{a.ai_summary}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
