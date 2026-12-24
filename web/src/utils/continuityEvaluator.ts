import rulesConfig from "../config/continuity_rules.json";
import externalEvidenceConfig from "../config/external_evidence.json";
import type { ConstellationStory } from "../data/mockConstellations";

export type ContinuityStatus = "有佐證" | "待補證" | "有矛盾" | "不適用";

export interface EvidenceRefItem {
  id: string | number;
  title: string;
  date: string;
  url: string;
  supportedFact: string;
}

export interface ContinuityCheckItem {
  key:
    | "person_continuity"
    | "site_continuity"
    | "commitment_continuity"
    | "outcome_continuity"
    | "external_evidence";
  label: string;
  status: ContinuityStatus;
  reason: string;
  evidenceRefs: EvidenceRefItem[];
  followUpQuestions: string[];
}

export interface StoryContinuityReport {
  triageLabel: "直通車・待編審" | "故事孵化室" | "語料典藏館";
  manualVerified: boolean;
  articleCount: number;
  eventCount: number;
  distinctYears: number;
  checks: ContinuityCheckItem[];
}

function extractArticleIdFromUrl(url: string, fallbackIdx: number): string | number {
  const m = url.match(/week\.mcu\.edu\.tw\/(\d+)/);
  return m ? Number(m[1]) : `node-${fallbackIdx}`;
}

export function evaluateStoryContinuityFrontend(story: ConstellationStory): StoryContinuityReport {
  const nodes = story.nodes ?? [];
  const repostMarkers = rulesConfig.dedup_rules?.repost_markers ?? [];
  const years = new Set<number>();
  const eventKeys = new Set<string>();

  nodes.forEach((n) => {
    if (n.year) years.add(n.year);
    const isRepost = repostMarkers.some((m) => n.title.includes(m));
    if (!isRepost) {
      eventKeys.add(`${n.year}:${n.title.slice(0, 18)}`);
    }
  });

  const articleIds = new Set<string | number>(
    nodes.map((n, idx) => extractArticleIdFromUrl(n.url, idx))
  );

  const toRef = (n: ConstellationStory["nodes"][number], idx: number, fact: string): EvidenceRefItem => ({
    id: extractArticleIdFromUrl(n.url, idx),
    title: n.title,
    date: `${n.year}`,
    url: n.url,
    supportedFact: fact,
  });

  // 1. 人物延續：優先依設定檔 person_aliases 比對（不同年度至少兩篇出現同一具名人物），或偵測跨篇主體/明文交接
  const handoverRegex = /(交棒|接棒|交接|接手|延續推動)/;
  const genericTerms = new Set(["校友", "中心", "社區", "團隊", "學生", "師生", "學校", "單位", "系所", "學院"]);
  const namedEntityRegex = /([「《][^」》]{2,14}[」》]|[一-龥]{2,4}(?:教授|老師|主任|校長|學長|基金會|國小|國中|高中))/g;
  const personAliases = ((rulesConfig as { person_aliases?: Record<string, string[]> }).person_aliases ?? {});
  const entityHits = new Map<string, number[]>();
  const handoverIndices: number[] = [];

  nodes.forEach((n, idx) => {
    const txt = `${n.title} ${n.excerpt}`;
    if (handoverRegex.test(txt) && !/匿名/.test(txt)) {
      handoverIndices.push(idx);
    }
    for (const [canonical, variants] of Object.entries(personAliases)) {
      if (variants.some((v) => txt.includes(v))) {
        const arr = entityHits.get(canonical) ?? [];
        arr.push(idx);
        entityHits.set(canonical, arr);
      }
    }
    const matches = txt.match(namedEntityRegex) ?? [];
    new Set(matches).forEach((ent) => {
      const clean = ent.replace(/[「」《》]/g, "");
      if (!genericTerms.has(clean) && !clean.includes("匿名") && !clean.includes("學生")) {
        const arr = entityHits.get(clean) ?? [];
        arr.push(idx);
        entityHits.set(clean, arr);
      }
    });
  });

  const recurringEntities = Array.from(entityHits.entries()).filter(([, idxs]) => {
    if (idxs.length < 2) return false;
    const distinctYearsForEntity = new Set(idxs.map((i) => nodes[i]?.year).filter(Boolean));
    return distinctYearsForEntity.size >= 2;
  });
  const personHitIndices = Array.from(
    new Set([
      ...handoverIndices,
      ...recurringEntities.flatMap(([, idxs]) => idxs),
    ])
  ).slice(0, 4);

  const hasPersonLink = recurringEntities.length > 0 || handoverIndices.length > 0;
  const personCheck: ContinuityCheckItem = {
    key: "person_continuity",
    label: "人物延續",
    status: hasPersonLink ? "有佐證" : "待補證",
    reason: hasPersonLink
      ? `偵測到跨篇具名主體或明文交接脈絡（${recurringEntities.map(([e]) => e).slice(0, 3).join("、") || "具明文交接紀錄"}）。`
      : "目前僅有單點活動或主題關鍵字，尚缺跨篇具名人物、團隊或明文交接依據（匿名學生不可跨篇猜測）。",
    evidenceRefs: personHitIndices.map((idx) => toRef(nodes[idx], idx, "跨篇主體／交接紀錄")),
    followUpQuestions: hasPersonLink ? [] : ["請確認各年度參與團隊或負責人之間是否有正式交接或承續關係？"],
  };

  // 2. 場域延續：檢查不同場地衝突，或具體場地／系列巡迴路徑，僅引用命中文章
  let siteConflict: string | null = null;
  const conflictIndices: number[] = [];
  for (const group of rulesConfig.site_disambiguation ?? []) {
    const found = new Set<string>();
    nodes.forEach((n, idx) => {
      const txt = `${n.title} ${n.excerpt}`;
      for (const site of group.distinct_sites ?? []) {
        if (txt.includes(site)) {
          found.add(site);
          conflictIndices.push(idx);
        }
      }
    });
    if (found.size > 1) {
      siteConflict = `偵測到不同場地混入同一故事線（${Array.from(found).join("、")}），依規則不得合併為同一設施。`;
      break;
    }
  }

  const siteRegex = /(國小|國中|高中|社區|老街|場館|分部|分校|中心|實驗場|廣場|市集|巡迴|移轉)/;
  const siteHitIndices = nodes
    .map((n, idx) => (siteRegex.test(`${n.title} ${n.excerpt}`) ? idx : -1))
    .filter((idx) => idx >= 0)
    .slice(0, 4);

  const siteCheck: ContinuityCheckItem = siteConflict
    ? {
        key: "site_continuity",
        label: "場域延續",
        status: "有矛盾",
        reason: siteConflict,
        evidenceRefs: Array.from(new Set(conflictIndices)).slice(0, 4).map((idx) => toRef(nodes[idx], idx, "場地歸屬衝突")),
        followUpQuestions: ["請拆分不同場地之報導，確認各自對應的實際設施。"],
      }
    : {
        key: "site_continuity",
        label: "場域延續",
        status: siteHitIndices.length >= 2 || (story.campus && story.campus !== "跨校區" && siteHitIndices.length >= 1) ? "有佐證" : "待補證",
        reason:
          siteHitIndices.length >= 2 || (story.campus && story.campus !== "跨校區" && siteHitIndices.length >= 1)
            ? `具明確場域或系列巡迴路徑紀錄（${story.campus}）。`
            : "報導僅標註校區層級或未載明具體設施、社區或巡迴路徑，列為待補證。",
        evidenceRefs: siteHitIndices.map((idx) => toRef(nodes[idx], idx, "場域／系列路徑紀錄")),
        followUpQuestions:
          siteHitIndices.length >= 2 ? [] : ["請補充實際執行之具體場館、社區或合作學校名稱。"],
      };

  // 分句過濾：排除未來式、目標及否定語境對成果和已執行的誤判
  const futureOrTargetClauseRegex = /(預計|預定|擬於|將於|規劃|明年|未來|目標|期盼|盼能|爭取)/;
  const negationClauseRegex = /(未達|尚未|未能|未如預期|不達|無法|取消|暫緩)/;
  const splitClauses = (txt: string) => txt.split(/[，。；！？\n]+/).map((s) => s.trim()).filter(Boolean);
  const hasRealizedMatch = (txt: string, pattern: RegExp) =>
    splitClauses(txt).some(
      (c) => pattern.test(c) && !futureOrTargetClauseRegex.test(c) && !negationClauseRegex.test(c)
    );
  const hasUnmetOutcome = (txt: string) =>
    splitClauses(txt).some((c) => negationClauseRegex.test(c));

  // 3. 承諾延續：區分願景／規劃與後續實際執行，優先條件不代表個案獲選
  const commitmentRegex = /(承諾|目標|預計|規劃|交棒|啟動|計畫|優先條件)/;
  const actionRegex = /(已完成|完成|導入|實施|自主營運|舉辦|併網|獲獎|啟用|頒發|驗收)/;
  const commitIdxs = nodes.map((n, i) => (commitmentRegex.test(`${n.title} ${n.excerpt}`) ? i : -1)).filter((i) => i >= 0);
  const actionIdxs = nodes.map((n, i) => (hasRealizedMatch(`${n.title} ${n.excerpt}`, actionRegex) ? i : -1)).filter((i) => i >= 0);
  const commitRefs = Array.from(new Set([...commitIdxs.slice(0, 2), ...actionIdxs.slice(0, 2)]));

  const commitmentCheck: ContinuityCheckItem =
    commitIdxs.length > 0 && actionIdxs.length > 0
      ? {
          key: "commitment_continuity",
          label: "承諾延續",
          status: "有佐證",
          reason: "已對應前期規劃／承諾與後續實際執行行動（仍須人工編審確認是否達標，不得逕稱承諾兌現）。",
          evidenceRefs: commitRefs.map((idx) => toRef(nodes[idx], idx, "規劃與後續行動")),
          followUpQuestions: ["請確認原定目標期限與實際達成比例是否已有結案紀錄。"],
        }
      : {
          key: "commitment_continuity",
          label: "承諾延續",
          status: "待補證",
          reason: "僅見願景、優先條件或單點報導，尚缺明確目標期限與後續執行對照（舊資料缺欄位不代表零成效）。",
          evidenceRefs: commitRefs.slice(0, 2).map((idx) => toRef(nodes[idx], idx, "承諾基準待補")),
          followUpQuestions: ["此計畫啟動時是否有明確的年度目標、期限或主責承諾？"],
        };

  // 4. 成果延續：區分「活動人次」與「實際改變／後續採用／自主運作」，按分句排除未來式、目標與否定語境
  const concreteOutcomeRegex = /(自主營運|減碳|節電|減少.*使用|併網|導入.*營運|制度化|獲.*獎|認證|完成建置|經驗收)/;
  const activityOnlyRegex = /(\d+\s*(?:人|人次|攤位|場次|學年度))/;
  const scopeMismatchRegex = /(口徑不同|機組研究.*總電量)/;

  const mismatchIdxs = nodes.map((n, i) => (scopeMismatchRegex.test(`${n.title} ${n.excerpt}`) ? i : -1)).filter((i) => i >= 0);
  const concreteIdxs = nodes.map((n, i) => (hasRealizedMatch(`${n.title} ${n.excerpt}`, concreteOutcomeRegex) ? i : -1)).filter((i) => i >= 0);
  const unmetIdxs = nodes.map((n, i) => (hasUnmetOutcome(`${n.title} ${n.excerpt}`) ? i : -1)).filter((i) => i >= 0);
  const activityIdxs = nodes.map((n, i) => (activityOnlyRegex.test(`${n.title} ${n.excerpt}`) ? i : -1)).filter((i) => i >= 0);

  const outcomeCheck: ContinuityCheckItem =
    mismatchIdxs.length > 0
      ? {
          key: "outcome_continuity",
          label: "成果延續",
          status: "有矛盾",
          reason: "偵測到不同口徑之數據混比（例如單一機組研究與校區總電量），不可推算成效或判定失效。",
          evidenceRefs: mismatchIdxs.map((idx) => toRef(nodes[idx], idx, "口徑差異警示")),
          followUpQuestions: ["請提供同口徑、同期間與同範圍的基準數據後再行評估。"],
        }
      : concreteIdxs.length > 0
      ? {
          key: "outcome_continuity",
          label: "成果延續",
          status: "有佐證",
          reason: "具備實際改變、後續採用或自主運作紀錄（仍須核對統計期間、範圍與單位口徑）。",
          evidenceRefs: concreteIdxs.slice(0, 3).map((idx) => toRef(nodes[idx], idx, "具體改變／自主運作紀錄")),
          followUpQuestions: activityIdxs.length > 0 ? ["請確認活動人次與實際成效之統計口徑是否分開列示。"] : [],
        }
      : {
        key: "outcome_continuity",
        label: "成果延續",
        status: "待補證",
        reason:
          unmetIdxs.length > 0
            ? "報導載有未達目標或未如預期項目（已保留供追蹤），尚無已完成之具體成效佐證。"
            : activityIdxs.length > 0
            ? "目前僅見活動場次、攤位數或人次紀錄，尚無實際改變、後續採用或自主運作佐證（缺欄位不等於零成效）。"
            : "僅見規劃、目標或一般報導摘要，尚缺已完成且可核對口徑之量化成效（缺欄位不等於零成效）。",
        evidenceRefs: (unmetIdxs.length > 0 ? unmetIdxs : activityIdxs).slice(0, 2).map((idx) =>
          toRef(nodes[idx], idx, unmetIdxs.length > 0 ? "未達目標／待追蹤紀錄" : "活動／人次紀錄（待補實效）")
        ),
        followUpQuestions: ["請補充具體統計期間、範圍、單位及實際改變（含未達預期項目）。"],
        };

  // 5. 外部佐證：必須檢核 verification_status === "verified" 且非轉載
  const matchedExt = (externalEvidenceConfig.records ?? []).filter(
    (r) =>
      r.story_id === story.id ||
      (r.article_ids ?? []).some((aid) => articleIds.has(aid))
  );
  const verifiedExt = matchedExt.filter(
    (r) => r.source_relation !== "repost" && r.verification_status === "verified"
  );
  const extCheck: ContinuityCheckItem =
    verifiedExt.length > 0
      ? {
          key: "external_evidence",
          label: "外部佐證",
          status: "有佐證",
          reason: `已關聯 ${verifiedExt.length} 筆已查核外部證據（${verifiedExt.some((r) => r.source_relation === "independent_third_party") ? "獨立第三方" : "合作夥伴佐證，非獨立第三方"}）。`,
          evidenceRefs: verifiedExt.map((r) => ({
            id: r.id,
            title: r.publisher,
            date: r.published_at,
            url: r.url,
            supportedFact: r.supported_fact,
          })),
          followUpQuestions: verifiedExt.some((r) => r.source_relation === "independent_third_party")
            ? []
            : ["目前已具合作方佐證，如欲強化可信度，建議補充獨立第三方或校外評鑑紀錄。"],
        }
      : {
          key: "external_evidence",
          label: "外部佐證",
          status: "待補證",
          reason: "目前尚無已查核（verified）之外部證據紀錄（重複轉載或未查核資料不計入），列為待補證。",
          evidenceRefs: [],
          followUpQuestions: ["是否有合作單位官網、政府公開資料或第三方報導可資佐證？"],
        };

  const checks = [personCheck, siteCheck, commitmentCheck, outcomeCheck, extCheck];
  const hasContradiction = checks.some((c) => c.status === "有矛盾");
  const hasEntityOrSite = personCheck.status === "有佐證" || siteCheck.status === "有佐證";
  const hasOutcome = outcomeCheck.status === "有佐證";
  const meetsThreshold = years.size >= 3 && nodes.length >= 3;

  // 真實分流決策（不再由 story.track 反推）
  let triageLabel: StoryContinuityReport["triageLabel"] = "語料典藏館";
  if (meetsThreshold && hasEntityOrSite && hasOutcome && !hasContradiction) {
    triageLabel = "直通車・待編審";
  } else if (hasEntityOrSite || hasContradiction || nodes.length >= 2) {
    triageLabel = "故事孵化室";
  }

  return {
    triageLabel,
    manualVerified: false,
    articleCount: nodes.length,
    eventCount: eventKeys.size,
    distinctYears: years.size,
    checks,
  };
}
