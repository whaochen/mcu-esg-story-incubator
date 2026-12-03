import type { Article, ReviewLog, Story } from "../types";

export interface Stats {
  totalArticles: number;
  discovered: number;
  developing: number;
  publishedGradeA: number;
}

interface DryRunData {
  total_fetched?: number;
  articles?: Array<{
    id: number;
    title: string;
    published_at: string;
    wp_url: string;
    filter_status: string;
    campus?: string;
    gri_tags?: string[] | string;
    stars_tags?: string[] | string;
    maturity_score?: number;
    ai_summary?: string;
  }>;
  stories?: Story[];
}

async function fetchJsonOrNull<T>(url: string): Promise<T | null> {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const ct = resp.headers.get("content-type") || "";
    if (!ct.includes("application/json")) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

async function loadDryRun(): Promise<DryRunData> {
  const data = await fetchJsonOrNull<DryRunData>("/dry_run_50.json");
  return data ?? { articles: [], stories: [] };
}

export async function fetchStats(): Promise<Stats> {
  const apiData = await fetchJsonOrNull<Stats>("/api/stats");
  if (apiData) return apiData;

  const dry = await loadDryRun();
  const stories = dry.stories ?? [];
  return {
    totalArticles: dry.total_fetched ?? dry.articles?.length ?? 0,
    discovered: stories.filter((s) => s.status === "discovered").length,
    developing: stories.filter((s) => s.status === "developing").length,
    publishedGradeA: stories.filter((s) => s.status === "published" && s.total_score >= 20).length,
  };
}

export async function fetchStories(): Promise<Story[]> {
  const apiData = await fetchJsonOrNull<{ stories: Story[] }>("/api/stories");
  if (apiData?.stories) return apiData.stories;

  const dry = await loadDryRun();
  return dry.stories ?? [];
}

export async function fetchStoryDetail(
  id: string
): Promise<{ story: Story; articles: Article[]; logs: ReviewLog[] }> {
  const apiData = await fetchJsonOrNull<{ story: Story; articles: Article[]; logs: ReviewLog[] }>(
    `/api/stories/${id}`
  );
  if (apiData?.story) return apiData;

  const dry = await loadDryRun();
  const story = (dry.stories ?? []).find((s) => s.id === id);
  if (!story) {
    throw new Error("Story not found");
  }
  return { story, articles: [], logs: [] };
}

export async function fetchArticles(q: string, filterStatus: string): Promise<Article[]> {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (filterStatus) params.set("filter_status", filterStatus);

  const apiData = await fetchJsonOrNull<{ articles: Article[] }>(`/api/articles?${params.toString()}`);
  if (apiData?.articles) return apiData.articles;

  const dry = await loadDryRun();
  const keyword = q.trim().toLowerCase();
  return (dry.articles ?? [])
    .map((a) => ({
      id: a.id,
      wp_url: a.wp_url,
      title: a.title,
      published_at: a.published_at,
      publish_year: Number(a.published_at?.slice(0, 4) || 0),
      campus: a.campus ?? "",
      gri_tags: Array.isArray(a.gri_tags) ? JSON.stringify(a.gri_tags) : a.gri_tags ?? "[]",
      stars_tags: Array.isArray(a.stars_tags) ? JSON.stringify(a.stars_tags) : a.stars_tags ?? "[]",
      ai_summary: a.ai_summary ?? "",
      maturity_score: a.maturity_score ?? 0,
      filter_status: a.filter_status,
    }))
    .filter((a) => {
      if (filterStatus && a.filter_status !== filterStatus) return false;
      if (keyword && !a.title.toLowerCase().includes(keyword) && !a.ai_summary.toLowerCase().includes(keyword)) {
        return false;
      }
      return true;
    });
}
