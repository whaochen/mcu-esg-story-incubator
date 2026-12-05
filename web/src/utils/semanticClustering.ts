import type { Article } from "../types";

export interface SemanticCluster {
  id: string;
  name: string;
  description: string;
  articles: Article[];
  yearStart: number;
  yearEnd: number;
  topCampuses: string[];
  topTags: string[];
  strengthScore: number; // 0-100 群聚強度/成熟度
}

const CLUSTER_RULES: Array<{
  id: string;
  name: string;
  description: string;
  keywords: string[];
}> = [
  {
    id: "indigenous-culture",
    name: "原住民與文化共融",
    description: "聚焦原住民族文化傳承、部落共學、族語推廣與多元族群陪伴行動。",
    keywords: ["原住民", "原民", "部落", "族語", "文化祭", "文化傳承"],
  },
  {
    id: "usr-community",
    name: "USR 與社區陪伴",
    description: "師生走入鄰里、老街與偏鄉，透過設計服務、伴讀與地方創生實踐大學社會責任。",
    keywords: ["社區", "在地", "usr", "地方創生", "伴讀", "志工", "社會實踐", "老街", "gri 413"],
  },
  {
    id: "netzero-circular",
    name: "淨零校園與循環減廢",
    description: "涵蓋太陽能光電、智慧電表、碳盤查、海廢再生與校園生物多樣性守護。",
    keywords: ["淨零", "減碳", "節能", "綠電", "太陽能", "碳盤查", "廢棄物", "生態", "gri 302", "gri 304", "gri 305", "gri 306"],
  },
  {
    id: "cross-edu-global",
    name: "跨域永續教育與國際連結",
    description: "結合十力教育、通識課程創新與美國／金門分校跨文化永續對話。",
    keywords: ["十力", "課程", "國際", "美國分校", "跨國", "教育", "ac 課程", "gri 404"],
  },
];

function parseTags(raw: string): string[] {
  try {
    const arr = JSON.parse(raw || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function buildSemanticClusters(articles: Article[]): SemanticCluster[] {
  const buckets = new Map<string, Article[]>();
  for (const r of CLUSTER_RULES) buckets.set(r.id, []);
  buckets.set("governance-resilience", []);

  for (const art of articles) {
    const tags = [...parseTags(art.gri_tags), ...parseTags(art.stars_tags)];
    const haystack = `${art.title} ${art.ai_summary} ${art.campus} ${tags.join(" ")}`.toLowerCase();

    let matchedId = "governance-resilience";
    for (const rule of CLUSTER_RULES) {
      if (rule.keywords.some((kw) => haystack.includes(kw))) {
        matchedId = rule.id;
        break;
      }
    }
    buckets.get(matchedId)!.push(art);
  }

  const allDefs = [
    ...CLUSTER_RULES,
    {
      id: "governance-resilience",
      name: "校園治理與永續韌性",
      description: "涵蓋校務發展、校友凝聚力、師生健康安全與制度內化等永續治理行動。",
      keywords: [],
    },
  ];

  const clusters: SemanticCluster[] = [];
  for (const def of allDefs) {
    const list = buckets.get(def.id) ?? [];
    if (list.length === 0) continue;

    const years = list.map((a) => a.publish_year).filter((y) => y > 0);
    const yearStart = years.length ? Math.min(...years) : 2026;
    const yearEnd = years.length ? Math.max(...years) : 2026;

    // 統計校區分佈
    const campusCount = new Map<string, number>();
    const tagCount = new Map<string, number>();
    let maturitySum = 0;

    for (const a of list) {
      const c = a.campus?.trim() || "跨校區";
      campusCount.set(c, (campusCount.get(c) ?? 0) + 1);
      maturitySum += a.maturity_score || 3;
      for (const t of [...parseTags(a.gri_tags), ...parseTags(a.stars_tags)]) {
        tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
      }
    }

    const topCampuses = Array.from(campusCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c]) => c);

    const topTags = Array.from(tagCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([t]) => t);

    const avgMaturity = maturitySum / list.length;
    const strengthScore = Math.min(100, Math.round((avgMaturity / 5) * 60 + Math.min(40, list.length * 4)));

    clusters.push({
      id: def.id,
      name: def.name,
      description: def.description,
      articles: list,
      yearStart,
      yearEnd,
      topCampuses,
      topTags,
      strengthScore,
    });
  }

  return clusters.sort((a, b) => b.articles.length - a.articles.length);
}
