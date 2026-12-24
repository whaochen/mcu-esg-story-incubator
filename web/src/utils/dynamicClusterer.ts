import type { ConstellationStory } from "../data/mockConstellations";
import curationMenusConfig from "../config/curation_menus.json";
import continuityRulesConfig from "../config/continuity_rules.json";
import { evaluateStoryContinuityFrontend } from "./continuityEvaluator";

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
function normalizeEntityAlias(raw: string): string {
  const aliases = (continuityRulesConfig.aliases ?? {}) as Record<string, string[]>;
  for (const [canonical, variants] of Object.entries(aliases)) {
    if (raw === canonical || variants.includes(raw)) {
      return canonical;
    }
  }
  return raw;
}

/**
 * 萃取具名計畫、活動系列、特定合作學校/場域或具名主體。
 * 找不到具體共同實體時回傳 null（留在典藏館），避免把同校區、同 GRI 或泛稱硬湊成一條故事。
 */
function extractSpecificEntity(art: RawDryRunArticle): { key: string; title: string } | null {
  const title = (art.title ?? "").trim();
  const text = `${title} ${art.ai_summary ?? ""}`;

  // 0. 優先依設定檔 series_rules 進行具名系列歸一（使用別名與必要共現關鍵詞，不寫死文章 ID）
  const seriesRules = (continuityRulesConfig as {
    series_rules?: Array<{
      id: string;
      title: string;
      aliases: string[];
      required_cooccurrence_keywords?: string[];
      exclude_title_keywords?: string[];
    }>;
  }).series_rules ?? [];

  for (const rule of seriesRules) {
    const aliasHit = rule.aliases.some((a) => text.includes(a));
    if (!aliasHit) continue;
    const excluded = (rule.exclude_title_keywords ?? []).some((ex) => title.includes(ex));
    if (excluded) continue;
    const reqs = rule.required_cooccurrence_keywords ?? [];
    if (reqs.length > 0 && !reqs.some((kw) => text.includes(kw))) continue;
    return { key: rule.id, title: rule.title };
  }

  const genericBlacklist = new Set([
    "銘傳一週",
    "銘傳大學",
    "本校",
    "社區",
    "校友",
    "中心",
    "學院",
    "學系",
    "活動",
    "計畫",
    "課程",
    "永續",
  ]);

  // 1. 引號內具名計畫／系列（如「綠能微電網計畫」）
  const quoted = title.match(/[「《]([^」》]{2,16})[」》]/);
  if (quoted && quoted[1] && !genericBlacklist.has(quoted[1])) {
    const norm = normalizeEntityAlias(quoted[1].trim());
    return { key: norm, title: norm };
  }

  // 2. 具名學校／合作組織／特定場域
  const orgMatch = text.match(/([一-龥]{2,6}(?:國小|國中|高中|基金會|實驗場|農場))/);
  if (orgMatch && orgMatch[1] && !genericBlacklist.has(orgMatch[1])) {
    const norm = normalizeEntityAlias(orgMatch[1].trim());
    return { key: norm, title: norm };
  }

  // 3. 具名系列／計畫／競賽／聯盟專稱（排除「...頒發獎」等截斷詞）
  const seriesMatch = title.match(/([一-龥A-Za-z0-9]{2,10}(?:報導獎|設計獎|文學獎|金點獎|聯盟|計畫|專案|市集|生活節|工作坊))/);
  if (seriesMatch && seriesMatch[1] && !genericBlacklist.has(seriesMatch[1])) {
    const norm = normalizeEntityAlias(seriesMatch[1].trim());
    return { key: norm, title: norm };
  }

  return null;
}

export function computeCuratedMenu(
  articles: RawDryRunArticle[],
  preset: MenuPresetId
): ConstellationStory[] {
  // 過濾掉僅沾邊的低含金量新聞，保留具實質永續價值語料
  const passed = articles.filter(
    (a) => a.filter_status === "passed" && (a.maturity_score ?? 3) >= 3
  );
  if (passed.length === 0) return [];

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
    const entity = extractSpecificEntity(art);
    if (!entity) continue; // 找不到具體共同實體，留在典藏館，不強行合併

    const theme = classifyTheme(art);
    const campus = normalizeCampus(art.campus);
    const key =
      rule.grouping === "campus" ? `${entity.key}::${campus}` : entity.key;
    const title =
      rule.grouping === "campus" && campus !== "跨校區"
        ? `${entity.title}（${campus}）`
        : entity.title;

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

  // 先對候選故事執行五項延續性與證據判斷，再依真實分流結果排序與菜單截取
  const evaluated = valid.map(([id, b]) => {
    const draft = buildStoryObject(
      id,
      b.title,
      b.campus,
      b.sub,
      b.items,
      "incubating",
      `目前累積 ${b.items.length} 篇實證，適合作為與主責單位交流共創、串聯後續進展的對話起點。`,
      inferLensFromTheme(id.split("::")[0], b.title)
    );
    const report = evaluateStoryContinuityFrontend(draft);
    const realTrack: ConstellationStory["track"] =
      report.triageLabel === "直通車・待編審"
        ? "express"
        : report.triageLabel === "故事孵化室"
        ? "incubating"
        : "archived";
    return {
      ...draft,
      track: realTrack,
      missingPuzzle:
        realTrack === "express"
          ? "已通過五項延續性檢核（直通車・待編審），請編審人員核實口徑與外部佐證後納入報告書。"
          : draft.missingPuzzle,
    };
  });

  const express = evaluated.filter((s) => s.track === "express").slice(0, expressLimit);
  const incubating = evaluated.filter((s) => s.track === "incubating").slice(0, incubatingLimit);

  return [...express, ...incubating];
}
