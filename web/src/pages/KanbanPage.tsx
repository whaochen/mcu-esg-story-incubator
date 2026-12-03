import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, FileText, ArrowRight } from "lucide-react";
import type { Story, StoryStatus } from "../types";

interface Stats {
  totalArticles: number;
  discovered: number;
  developing: number;
  publishedGradeA: number;
}

const COLUMNS: { status: StoryStatus; title: string; badge: string }[] = [
  { status: "discovered", title: "探索礦脈 (Discovered)", badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  { status: "developing", title: "孵化補件 (Developing)", badge: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300" },
  { status: "published", title: "核定交棒 (Published)", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
];

export function KanbanPage() {
  const [stats, setStats] = useState<Stats>({ totalArticles: 0, discovered: 0, developing: 0, publishedGradeA: 0 });
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/stats").then((r) => (r.ok ? (r.json() as Promise<Stats>) : null)),
      fetch("/api/stories").then((r) => (r.ok ? (r.json() as Promise<{ stories: Story[] }>) : { stories: [] })),
    ])
      .then(([sData, stData]) => {
        if (sData) setStats(sData);
        if (stData?.stories) setStories(stData.stories);
      })
      .finally(() => setLoading(false));
  }, []);

  const parseTags = (raw: string): string[] => {
    try {
      return JSON.parse(raw || "[]");
    } catch {
      return [];
    }
  };

  return (
    <div className="space-y-6">
      {/* 頂部 KPI 戰情列 */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "已盤點語料數", value: stats.totalArticles },
          { label: "待初篩礦脈", value: stats.discovered },
          { label: "孵化補件中", value: stats.developing },
          { label: "已核定 A 級主打", value: stats.publishedGradeA },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-1 text-2xl font-bold">{loading ? "—" : item.value}</p>
          </div>
        ))}
      </section>

      {/* 三欄式孵化看板 */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {COLUMNS.map((col) => {
          const items = stories.filter((s) => s.status === col.status);
          return (
            <div
              key={col.status}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm">{col.title}</h2>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${col.badge}`}>
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">尚無故事線</p>
              ) : (
                items.map((story) => {
                  const tags = [...parseTags(story.gri_tags), ...parseTags(story.stars_tags)].slice(0, 3);
                  const pct = Math.min(100, Math.round((story.total_score / 25) * 100));
                  return (
                    <Link
                      key={story.id}
                      to={`/stories/${story.id}`}
                      className="block rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-emerald-500 transition shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-sm leading-snug">{story.title}</h3>
                        <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{story.campus_dept || "跨校區"}</p>

                      <div className="mt-3 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {story.year_start}–{story.year_end}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5" />
                          {story.article_count} 篇
                        </span>
                      </div>

                      {tags.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {tags.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-3">
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>五維成熟度</span>
                          <span className="font-semibold">{story.total_score} / 25</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
