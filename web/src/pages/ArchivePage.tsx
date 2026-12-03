import { useEffect, useState } from "react";
import { Search, ExternalLink } from "lucide-react";
import type { Article } from "../types";

export function ArchivePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [q, setQ] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const loadArticles = () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (filterStatus) params.set("filter_status", filterStatus);
    fetch(`/api/articles?${params.toString()}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ articles: Article[] }>) : { articles: [] }))
      .then((d) => setArticles(d.articles || []));
  };

  useEffect(() => {
    loadArticles();
  }, [filterStatus]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadArticles()}
            placeholder="搜尋標題或 AI 摘要關鍵字..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">全部狀態</option>
          <option value="passed">passed（通過雙道篩選）</option>
          <option value="excluded_rule">excluded_rule（規則排除）</option>
          <option value="excluded_ai">excluded_ai（AI 排除）</option>
        </select>
        <button
          onClick={loadArticles}
          className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
        >
          搜尋
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <tr>
              <th className="p-3">發布日期</th>
              <th className="p-3">標題</th>
              <th className="p-3">校區／系所</th>
              <th className="p-3">篩選狀態</th>
              <th className="p-3">原文</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {articles.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="p-3 text-xs whitespace-nowrap">{a.published_at.slice(0, 10)}</td>
                <td className="p-3 font-medium">{a.title}</td>
                <td className="p-3 text-xs text-slate-500">{a.campus || "—"}</td>
                <td className="p-3 text-xs">{a.filter_status}</td>
                <td className="p-3">
                  <a href={a.wp_url} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline inline-flex items-center gap-1 text-xs">
                    連結 <ExternalLink className="w-3 h-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
