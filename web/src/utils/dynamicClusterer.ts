import type { ConstellationStory } from "../data/mockConstellations";
import curationMenusConfig from "../config/curation_menus.json";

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

export interface MenuFilterRule {
  themeIds?: string[];
  campuses?: string[];
  keywords?: string[];
  grouping: "theme" | "campus" | "standards" | "theme_campus_indicator";
  expressLimit?: number;
  incubatingLimit?: number;
}

export interface MenuPresetConfig {
  id: string;
  label: string;
  desc: string;
  mode: "flagship" | "scoped";
  filterRule: MenuFilterRule;
}

export type MenuPresetId = string;

export const MENU_PRESETS: MenuPresetConfig[] = curationMenusConfig.menus as MenuPresetConfig[];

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

function inferLensFromTheme(themeId: string, title: string): ConstellationStory["lens"] {
  if (themeId === "indigenous-culture" || themeId === "usr-community") return "local";
  if (themeId === "netzero-circular") return "netzero";
  if (title.includes("美國") || title.includes("國際") || title.includes("跨國")) return "global";
  return "ten_powers";
}

function buildStoryObject(
  id: string,
  title: string,
  campus: ConstellationStory["campus"],
  sub: string,
  items: RawDryRunArticle[],
  track: "express" | "incubating",
  obs: string,
  lens: ConstellationStory["lens"] = "netzero"
): ConstellationStory {
  const sorted = [...items].sort((a, c) => (a.published_at || "").localeCompare(c.published_at || ""));
  const years = sorted.map((x) => Number((x.published_at || "").slice(0, 4))).filter((y) => y > 0);
  const yearStart = years.length ? Math.min(...years) : 2026;
  const yearEnd = years.length ? Math.max(...years) : 2026;
  const griUnion = Array.from(new Set(sorted.flatMap((x) => x.gri_tags ?? []))).slice(0, 4);
  const starsUnion = Array.from(new Set(sorted.flatMap((x) => x.stars_tags ?? []))).slice(0, 3);

  return {
    id,
    title,
    subtitle: `${campus} · ${sub}`,
    campus,
    department: campus,
    lens,
    status: track === "express" ? "mature" : "incubating",
    track,
    temperature: track === "express" ? 40 : 38,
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
  };
}

/**
 * 依據所選「校務策展菜單」嚴選出一桌菜（同時包含免孵直通車主菜與故事孵化室潛力線）。
 */
export function computeCuratedMenu(
  articles: RawDryRunArticle[],
  preset: MenuPresetId
): ConstellationStory[] {
  // 過濾掉僅沾邊的低含金量新聞，保留具實質永續價值語料
  const passed = articles.filter(
    (a) => a.filter_status === "passed" && (a.maturity_score ?? 3) >= 3
  );
  if (passed.length === 0) return [];

  if (preset === "flagship") {
    // 菜單 A：主題旗艦直通車 (最多 5 條) + 高潛力細分校區孵化室 (精選 3 條)
    const themeBuckets = new Map<string, { name: string; sub: string; items: RawDryRunArticle[] }>();
    const campusSubBuckets = new Map<string, { title: string; campus: ConstellationStory["campus"]; sub: string; items: RawDryRunArticle[] }>();

    for (const art of passed) {
      const theme = classifyTheme(art);
      const campus = normalizeCampus(art.campus);
      if (!themeBuckets.has(theme.id)) {
        themeBuckets.set(theme.id, { name: theme.name, sub: theme.sub, items: [] });
      }
      themeBuckets.get(theme.id)!.items.push(art);

      if (campus !== "跨校區") {
        const ck = `${theme.id}::${campus}`;
        if (!campusSubBuckets.has(ck)) {
          campusSubBuckets.set(ck, { title: `${theme.name} × ${campus}`, campus, sub: theme.sub, items: [] });
        }
        campusSubBuckets.get(ck)!.items.push(art);
      }
    }

    const express = Array.from(themeBuckets.entries())
      .sort((a, b) => b[1].items.length - a[1].items.length)
      .slice(0, 5)
      .map(([id, b]) =>
        buildStoryObject(
          id,
          b.name,
          "跨校區",
          b.sub,
          b.items,
          "express",
          "時間軸與紀實脈絡已臻完整，可作為對外溝通與校務政策對話之基準版本。",
          inferLensFromTheme(id, b.name)
        )
      );

    // 從校區細分中挑選篇數適中（2~40 篇）的高潛力主線作為孵化室
    const incubating = Array.from(campusSubBuckets.entries())
      .filter(([, b]) => b.items.length >= 2)
      .sort((a, b) => a[1].items.length - b[1].items.length)
      .slice(0, 3)
      .map(([id, b]) =>
        buildStoryObject(
          `inc-${id}`,
          b.title,
          b.campus,
          b.sub,
          b.items,
          "incubating",
          `目前累積 ${b.items.length} 篇校區實證，適合作為與主責單位交流共創、補齊量化成效的對話起點。`,
          inferLensFromTheme(id.split("::")[0], b.title)
        )
      );

    return [...express, ...incubating];
  }

  const activeMenu = MENU_PRESETS.find((m) => m.id === preset) ?? MENU_PRESETS[0];
  const rule = activeMenu.filterRule;

  // 依據設定檔 filterRule 進行語料篩選（Governance-as-Config）
  const scoped = passed.filter((a) => {
    const hasThemeRule = Boolean(rule.themeIds?.length);
    const hasCampusRule = Boolean(rule.campuses?.length);
    const hasKeywordRule = Boolean(rule.keywords?.length);

    if (!hasThemeRule && !hasCampusRule && !hasKeywordRule) return true;

    const themeMatch = hasThemeRule ? rule.themeIds!.includes(classifyTheme(a).id) : false;
    const campusRaw = (a.campus ?? "").toLowerCase();
    const campusMatch = hasCampusRule ? rule.campuses!.some((c) => campusRaw.includes(c.toLowerCase())) : false;

    let keywordMatch = false;
    if (hasKeywordRule) {
      const tags = [...(a.gri_tags ?? []), ...(a.stars_tags ?? [])].join(" ");
      const haystack = `${a.title} ${a.ai_summary ?? ""} ${a.campus ?? ""} ${tags}`.toLowerCase();
      keywordMatch = rule.keywords!.some((kw) => haystack.includes(kw.toLowerCase()));
    }

    return themeMatch || campusMatch || keywordMatch;
  });

  const buckets = new Map<
    string,
    { title: string; campus: ConstellationStory["campus"]; sub: string; items: RawDryRunArticle[] }
  >();

  for (const art of scoped) {
    const theme = classifyTheme(art);
    const campus = normalizeCampus(art.campus);
    const indicator = art.gri_tags?.[0] || art.stars_tags?.[0] || "一般永續";

    const key =
      rule.grouping === "campus"
        ? `${theme.id}::${campus}`
        : rule.grouping === "standards"
        ? `${theme.id}::${indicator}`
        : `${theme.id}::${campus}::${indicator}`;
    const title =
      rule.grouping === "campus"
        ? `${theme.name} × ${campus}`
        : rule.grouping === "standards"
        ? `${theme.name} × ${indicator}`
        : `${theme.name} × ${campus}`;

    if (!buckets.has(key)) {
      buckets.set(key, {
        title,
        campus: rule.grouping === "standards" ? "跨校區" : campus,
        sub: theme.sub,
        items: [],
      });
    }
    buckets.get(key)!.items.push(art);
  }

  const valid = Array.from(buckets.entries())
    .filter(([, b]) => b.items.length >= 2)
    .sort((a, b) => b[1].items.length - a[1].items.length);

  const expressLimit = rule.expressLimit ?? 5;
  const incubatingLimit = rule.incubatingLimit ?? 3;

  // 嚴選前 expressLimit 條進入直通車，中段挑出 incubatingLimit 條進入孵化室，避免氾濫
  const express = valid.slice(0, expressLimit).map(([id, b]) =>
    buildStoryObject(
      id,
      b.title,
      b.campus,
      b.sub,
      b.items,
      "express",
      "時間軸與紀實脈絡已臻完整，可作為對外溝通與校務政策對話之基準版本。",
      inferLensFromTheme(id.split("::")[0], b.title)
    )
  );

  const incubating = valid.slice(expressLimit, expressLimit + incubatingLimit).map(([id, b]) =>
    buildStoryObject(
      id,
      b.title,
      b.campus,
      b.sub,
      b.items,
      "incubating",
      `目前累積 ${b.items.length} 篇實證，適合作為與主責單位交流共創、串聯後續進展的對話起點。`,
      inferLensFromTheme(id.split("::")[0], b.title)
    )
  );

  return [...express, ...incubating];
}
