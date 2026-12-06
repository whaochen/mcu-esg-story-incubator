import type { ConstellationStory } from "../data/mockConstellations";

export interface RawDryRunArticle {
  id: number;
  title: string;
  published_at: string;
  wp_url: string;
  filter_status: string;
  campus?: string;
  lens?: string;
  gri_tags?: string[];
  stars_tags?: string[];
  maturity_score?: number;
  ai_summary?: string;
}

export interface ClusterDimensions {
  theme: boolean;
  campus: boolean;
  indicator: boolean;
}

const THEME_RULES: Array<{ id: string; name: string; sub: string; keywords: string[] }> = [
  {
    id: "indigenous-culture",
    name: "原住民與文化共融",
    sub: "文化傳承與多元共融",
    keywords: ["原住民", "原民", "部落", "族語", "文化祭", "文化傳承"],
  },
  {
    id: "usr-community",
    name: "USR 與社區陪伴",
    sub: "在地關懷與社會實踐",
    keywords: ["社區", "在地", "usr", "地方創生", "伴讀", "志工", "社會實踐", "老街", "gri 413"],
  },
  {
    id: "netzero-circular",
    name: "淨零校園與循環減廢",
    sub: "環境永續與淨零行動",
    keywords: ["淨零", "減碳", "節能", "綠電", "太陽能", "碳盤查", "廢棄物", "生態", "gri 302", "gri 304", "gri 305", "gri 306"],
  },
  {
    id: "cross-edu-global",
    name: "跨域永續教育與國際連結",
    sub: "十力教育與國際視野",
    keywords: ["十力", "課程", "國際", "美國分校", "跨國", "教育", "ac 課程", "gri 404"],
  },
];

function classifyTheme(art: RawDryRunArticle): { id: string; name: string; sub: string } {
  const tags = [...(art.gri_tags ?? []), ...(art.stars_tags ?? [])];
  const haystack = `${art.title} ${art.ai_summary ?? ""} ${art.campus ?? ""} ${tags.join(" ")}`.toLowerCase();
  for (const r of THEME_RULES) {
    if (r.keywords.some((kw) => haystack.includes(kw))) {
      return { id: r.id, name: r.name, sub: r.sub };
    }
  }
  return { id: "governance-resilience", name: "校園治理與永續韌性", sub: "校務發展與制度內化" };
}

function normalizeCampus(raw?: string): ConstellationStory["campus"] {
  const s = (raw ?? "").trim();
  if (s.includes("桃園")) return "桃園校區";
  if (s.includes("台北") || s.includes("臺北")) return "台北校區";
  if (s.includes("金門")) return "金門分部";
  if (s.includes("美國")) return "美國分校";
  return "跨校區";
}

export function computeDynamicStories(
  articles: RawDryRunArticle[],
  dims: ClusterDimensions,
  minYearSpan: number,
  minMatureCount: number,
  minIncCount = 2
): ConstellationStory[] {
  const passed = articles.filter((a) => a.filter_status === "passed");
  if (passed.length === 0) return [];

  const buckets = new Map<
    string,
    { titleParts: string[]; sub: string; campus: ConstellationStory["campus"]; items: RawDryRunArticle[] }
  >();

  for (const art of passed) {
    const theme = classifyTheme(art);
    const campus = normalizeCampus(art.campus);
    const primaryIndicator = art.gri_tags?.[0] || art.stars_tags?.[0] || "一般永續";

    const keyParts: string[] = [];
    const titleParts: string[] = [];
    if (dims.theme) {
      keyParts.push(theme.id);
      titleParts.push(theme.name);
    }
    if (dims.campus) {
      keyParts.push(campus);
      titleParts.push(campus);
    }
    if (dims.indicator) {
      keyParts.push(primaryIndicator);
      titleParts.push(primaryIndicator);
    }
    if (keyParts.length === 0) {
      keyParts.push(theme.id);
      titleParts.push(theme.name);
    }

    const key = keyParts.join("::");
    if (!buckets.has(key)) {
      buckets.set(key, {
        titleParts,
        sub: theme.sub,
        campus: dims.campus ? campus : "跨校區",
        items: [],
      });
    }
    buckets.get(key)!.items.push(art);
  }

  const stories: ConstellationStory[] = [];
  for (const [key, b] of buckets.entries()) {
    if (b.items.length < minIncCount) continue;

    const sorted = [...b.items].sort((a, c) => (a.published_at || "").localeCompare(c.published_at || ""));
    const years = sorted
      .map((x) => Number((x.published_at || "").slice(0, 4)))
      .filter((y) => y > 0);
    const yearStart = years.length ? Math.min(...years) : 2026;
    const yearEnd = years.length ? Math.max(...years) : 2026;
    const yearSpan = yearEnd - yearStart + 1;

    const isMature = yearSpan >= minYearSpan && sorted.length >= minMatureCount;
    const griUnion = Array.from(new Set(sorted.flatMap((x) => x.gri_tags ?? []))).slice(0, 4);
    const starsUnion = Array.from(new Set(sorted.flatMap((x) => x.stars_tags ?? []))).slice(0, 3);

    const obs = isMature
      ? "時間軸與紀實脈絡已臻完整，可作為對外溝通與校務政策對話之基準版本。"
      : yearSpan < minYearSpan
      ? `時間軸跨度目前為 ${yearSpan} 年（直通車門檻 ${minYearSpan} 年），期待與業務單位共同串聯後續進展。`
      : `目前累積 ${sorted.length} 篇（直通車門檻 ${minMatureCount} 篇），適合作為與主責單位交流共創的對話起點。`;

    stories.push({
      id: key,
      title: b.titleParts.join(" × "),
      subtitle: `${b.campus} · ${b.sub}`,
      campus: b.campus,
      department: b.campus,
      lens: "netzero",
      status: isMature ? "mature" : "incubating",
      track: isMature ? "express" : "incubating",
      temperature: isMature ? 40 : 38,
      yearStart,
      yearEnd,
      griTags: griUnion,
      starsTags: starsUnion,
      missingPuzzle: obs,
      draftExcerpt: sorted[sorted.length - 1]?.ai_summary || "",
      nodes: sorted.map((x) => ({
        year: Number((x.published_at || "").slice(0, 4)) || 2026,
        title: x.title,
        url: x.wp_url,
        excerpt: x.ai_summary || "",
      })),
    });
  }

  return stories.sort((a, b) => b.nodes.length - a.nodes.length);
}
