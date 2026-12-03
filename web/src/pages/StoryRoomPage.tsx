import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ExternalLink, Download, ShieldAlert, CheckCircle2 } from "lucide-react";
import type { Article, ReviewLog, Story, StoryStatus } from "../types";

const DIMENSIONS = [
  { key: "score_time_depth", label: "時間縱深（延續性）" },
  { key: "score_institutionalization", label: "制度內化度（可持續性）" },
  { key: "score_tension", label: "衝突與轉變（故事張力）" },
  { key: "score_human_legacy", label: "人物與傳承（溫度與擴散）" },
  { key: "score_mrv_evidence", label: "標準與證據鏈（MRV 查證力）" },
] as const;

export function StoryRoomPage() {
  const { id } = useParams<{ id: string }>();
  const [story, setStory] = useState<Story | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [logs, setLogs] = useState<ReviewLog[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/stories/${id}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ story: Story; articles: Article[]; logs: ReviewLog[] }>) : Promise.reject("載入失敗")))
      .then((data) => {
        setStory(data.story);
        setArticles(data.articles || []);
        setLogs(data.logs || []);
      })
      .catch(() => setError("無法載入故事線資料"));
  }, [id]);

  if (error) return <p className="text-red-500">{error}</p>;
  if (!story) return <p className="text-sm text-slate-500">載入中...</p>;

  const gap = (() => {
    try {
      return JSON.parse(story.gap_analysis_json || "{}");
    } catch {
      return {};
    }
  })();

  const handleUpdate = async (patch: Partial<Story>) => {
    setSaving(true);
    setError("");
    try {
      const resp = await fetch(`/api/stories/${story.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await resp.json()) as { error?: string; total_score?: number };
      if (!resp.ok) {
        setError(data.error || "更新失敗");
        return;
      }
      setStory({ ...story, ...patch, total_score: data.total_score ?? story.total_score });
    } finally {
      setSaving(false);
    }
  };

  const handleExportMarkdown = () => {
    const md = [
      `# ${story.title}`,
      `- **校區／系所：** ${story.campus_dept}`,
      `- **年份跨度：** ${story.year_start}–${story.year_end}（共 ${story.article_count} 篇）`,
      `- **五維評分：** ${story.total_score} / 25`,
      ``,
      `## 歷史證據時間軸`,
      ...articles.map(
        (a) => `- **${a.published_at.slice(0, 10)}**｜[${a.title}](${a.wp_url})\n  - 摘要：${a.ai_summary}`
      ),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${story.id}-proposal.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allRedLinesPass = story.is_active === 1 && story.is_compliant === 1 && story.is_authorized === 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* 左欄：歷史證據時間軸 */}
      <section className="lg:col-span-7 space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h1 className="text-xl font-bold">{story.title}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {story.campus_dept} · {story.year_start}–{story.year_end}（{story.article_count} 篇）
          </p>
        </div>

        <div className="space-y-4 border-l-2 border-emerald-500/40 pl-4 ml-2">
          {articles.map((art) => (
            <article
              key={art.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{art.published_at.slice(0, 10)}</span>
                <a
                  href={art.wp_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  前往官網原文 <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <h3 className="font-semibold text-sm">{art.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{art.ai_summary}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 右欄：五維評分、紅線檢核、缺口分析與匯出 */}
      <aside className="lg:col-span-5 space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 p-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 狀態與匯出 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">編輯狀態機</span>
            <button
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
            >
              <Download className="w-3.5 h-3.5" />
              一鍵匯出提案包 (MD)
            </button>
          </div>
          <select
            disabled={saving}
            value={story.status}
            onChange={(e) => handleUpdate({ status: e.target.value as StoryStatus })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          >
            <option value="discovered">discovered（探索礦脈）</option>
            <option value="developing">developing（孵化補件）</option>
            <option value="published">published（核定交棒）</option>
            <option value="rejected">rejected（退回／歸檔）</option>
          </select>
        </div>

        {/* 五維評分 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold">五維成熟度評量</h2>
            <span className="text-sm font-bold text-emerald-600">{story.total_score} / 25</span>
          </div>
          {DIMENSIONS.map(({ key, label }) => (
            <div key={key} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>{label}</span>
                <span>{story[key]} / 5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={story[key]}
                onChange={(e) => handleUpdate({ [key]: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </div>
          ))}
        </div>

        {/* 紅線檢核 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">紅線檢核（一票否決）</h2>
            {allRedLinesPass && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
          </div>
          {[
            { key: "is_active" as const, label: "現況存續性（目前仍持續運作中）" },
            { key: "is_compliant" as const, label: "合規與聲譽風險（無爭議風險）" },
            { key: "is_authorized" as const, label: "當事人授權意願（同意公開）" },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={story[key] === 1}
                onChange={(e) => handleUpdate({ [key]: e.target.checked ? 1 : 0 })}
                className="accent-emerald-600"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        {/* AI 缺口分析 */}
        {(gap.missing_evidence?.length > 0 || gap.interview_questions?.length > 0) && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
            <h2 className="text-sm font-semibold">AI 缺口分析與補訪問題</h2>
            {gap.missing_evidence?.length > 0 && (
              <div>
                <p className="font-medium text-slate-500">缺少之 MRV 證據：</p>
                <ul className="list-disc pl-4 space-y-1 mt-1">
                  {gap.missing_evidence.map((m: string, i: number) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {gap.interview_questions?.length > 0 && (
              <div>
                <p className="font-medium text-slate-500 mt-2">建議補訪問題：</p>
                <ul className="list-disc pl-4 space-y-1 mt-1">
                  {gap.interview_questions.map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 簽核紀錄 */}
        {logs.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
            <h2 className="text-sm font-semibold">三層簽核紀錄</h2>
            {logs.map((l) => (
              <div key={l.id} className="border-t border-slate-100 dark:border-slate-800 pt-2">
                <span className="font-medium">{l.reviewer}</span> · {l.stage} · {l.action}
                {l.comment && <p className="text-slate-500 mt-0.5">{l.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
