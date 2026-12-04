export const SYNONYM_GROUPS: Array<{ triggers: string[]; suggestions: string[] }> = [
  {
    triggers: ["原住民", "原民", "部落"],
    suggestions: ["部落", "原民社", "文化祭", "族語", "偏鄉服務", "在地關懷", "文化傳承"],
  },
  {
    triggers: ["桃園", "龜山"],
    suggestions: ["在地關懷", "社區", "偏鄉服務", "綠電", "生態", "USR"],
  },
  {
    triggers: ["淨零", "減碳", "碳中和", "環保"],
    suggestions: ["碳盤查", "節能", "綠電", "永續", "環境", "太陽能"],
  },
  {
    triggers: ["社區", "在地", "地方"],
    suggestions: ["USR", "伴讀", "志工", "地方創生", "社會實踐", "老街"],
  },
];

const DEFAULT_SUGGESTIONS = ["永續", "USR", "地方創生", "綠電", "在地關懷"];

/**
 * 依據目前搜尋關鍵字與校區，回傳去重後的延伸關聯詞彙清單。
 */
export function getRelatedSynonyms(query: string, campus: string): string[] {
  const q = (query || "").trim().toLowerCase();
  const c = (campus || "").trim().toLowerCase();
  const matched = new Set<string>();

  for (const group of SYNONYM_GROUPS) {
    const hit = group.triggers.some(
      (t) => (q && q.includes(t.toLowerCase())) || (c && c !== "全部校區" && c.includes(t.toLowerCase()))
    );
    if (hit) {
      for (const s of group.suggestions) {
        if (s.toLowerCase() !== q) matched.add(s);
      }
    }
  }

  if (matched.size === 0) {
    for (const s of DEFAULT_SUGGESTIONS) {
      if (s.toLowerCase() !== q) matched.add(s);
    }
  }

  return Array.from(matched).slice(0, 7);
}
