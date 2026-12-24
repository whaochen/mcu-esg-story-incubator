import test from "node:test";
import assert from "node:assert/strict";
import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, "..");
const bundlePath = path.join(__dirname, ".tmp_dynamicClusterer.cjs");

esbuild.buildSync({
  entryPoints: [path.join(webDir, "src/utils/dynamicClusterer.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: bundlePath,
});

const { computeCuratedMenu, MENU_PRESETS } = await import(
  `file://${bundlePath.replace(/\\/g, "/")}`
);

const evalBundlePath = path.join(__dirname, ".tmp_continuityEvaluator.cjs");
esbuild.buildSync({
  entryPoints: [path.join(webDir, "src/utils/continuityEvaluator.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: evalBundlePath,
});
const { evaluateStoryContinuityFrontend } = await import(
  `file://${evalBundlePath.replace(/\\/g, "/")}`
);

test.after(() => {
  if (fs.existsSync(bundlePath)) fs.unlinkSync(bundlePath);
  if (fs.existsSync(evalBundlePath)) fs.unlinkSync(evalBundlePath);
});

test("反例：同校區、同 GRI 但不同國小／無關社區活動，菜單 A～H 皆不得組成任何故事", () => {
  const unrelatedArticles = [
    {
      id: 90001,
      title: "大崗國小計畫改善照明",
      ai_summary: "大崗國小計畫改善照明",
      published_at: "2022-05-01",
      wp_url: "https://www.week.mcu.edu.tw/90001/",
      campus: "桃園",
      filter_status: "passed",
      maturity_score: 4,
      gri_tags: ["GRI 413 當地社區"],
    },
    {
      id: 90002,
      title: "和平國小舉行朗讀活動",
      ai_summary: "和平國小舉行朗讀活動",
      published_at: "2023-06-01",
      wp_url: "https://www.week.mcu.edu.tw/90002/",
      campus: "桃園",
      filter_status: "passed",
      maturity_score: 4,
      gri_tags: ["GRI 413 當地社區"],
    },
    {
      id: 90003,
      title: "新春社區戶外寫生",
      ai_summary: "新春社區戶外寫生",
      published_at: "2024-02-15",
      wp_url: "https://www.week.mcu.edu.tw/90003/",
      campus: "桃園",
      filter_status: "passed",
      maturity_score: 4,
      gri_tags: ["GRI 413 當地社區"],
    },
  ];

  for (const menu of MENU_PRESETS) {
    const stories = computeCuratedMenu(unrelatedArticles, menu.id);
    assert.equal(
      stories.length,
      0,
      `菜單 ${menu.id} 不應將無關的三篇組成故事，實際產生 ${stories.length} 條`
    );
  }
});

test("反例：未完成的計畫（僅有規劃／預計）不能當成果進入直通車", () => {
  const plannedOnly = [
    {
      id: 91001,
      title: "「綠能微電網計畫」預計明年啟動",
      ai_summary: "綠能微電網計畫預計於桃園校區規劃建置。",
      published_at: "2022-04-01",
      wp_url: "https://www.week.mcu.edu.tw/91001/",
      campus: "桃園校區",
      filter_status: "passed",
      gri_tags: ["GRI 302 能源"],
    },
    {
      id: 91002,
      title: "「綠能微電網計畫」持續規劃設計中",
      ai_summary: "綠能微電網計畫進行場勘與設計規劃。",
      published_at: "2023-05-01",
      wp_url: "https://www.week.mcu.edu.tw/91002/",
      campus: "桃園校區",
      filter_status: "passed",
      gri_tags: ["GRI 302 能源"],
    },
    {
      id: 91003,
      title: "「綠能微電網計畫」預計評估廠商",
      ai_summary: "綠能微電網計畫預計進行後續評估。",
      published_at: "2024-06-01",
      wp_url: "https://www.week.mcu.edu.tw/91003/",
      campus: "桃園校區",
      filter_status: "passed",
      gri_tags: ["GRI 302 能源"],
    },
  ];

  const stories = computeCuratedMenu(plannedOnly, "flagship");
  const express = stories.filter((s) => s.track === "express");
  assert.equal(express.length, 0, "未完成的計畫不得進入直通車");
});

test("正例：具明確系列（如山山山）且有跨年具體成效可進入直通車，且不重複出現在孵化室", () => {
  const seriesArticles = [
    {
      id: 44238,
      title: "「山山山」生態市集系列首場啟動",
      ai_summary: "「山山山」系列於桃園社區展開，建立減塑攤位規範。",
      published_at: "2022-05-01",
      wp_url: "https://www.week.mcu.edu.tw/44238/",
      campus: "桃園校區",
      filter_status: "passed",
      gri_tags: ["GRI 413 當地社區"],
    },
    {
      id: 46263,
      title: "「山山山」移轉至龜山社區廣場舉辦",
      ai_summary: "「山山山」團隊延續推動，累計減少一次性餐具使用。",
      published_at: "2023-06-01",
      wp_url: "https://www.week.mcu.edu.tw/46263/",
      campus: "桃園校區",
      filter_status: "passed",
      gri_tags: ["GRI 413 當地社區"],
    },
    {
      id: 47924,
      title: "「山山山」巡迴市集導入社區自主營運",
      ai_summary: "「山山山」團隊完成制度化交接，由社區自主營運延續。",
      published_at: "2024-07-01",
      wp_url: "https://www.week.mcu.edu.tw/47924/",
      campus: "桃園校區",
      filter_status: "passed",
      gri_tags: ["GRI 413 當地社區"],
    },
  ];

  const stories = computeCuratedMenu(seriesArticles, "flagship");
  const express = stories.filter((s) => s.track === "express");
  const incubating = stories.filter((s) => s.track === "incubating");
  assert.equal(express.length, 1, "具明確系列與跨年自主營運成效應進入直通車");
  assert.equal(incubating.length, 0, "同一批文章不得同時出現在直通車及孵化室");
  assert.ok(express[0].title.includes("山山山"), "標題應能一眼識別該系列");
});

test("真實資料回歸：dry_run_50.json 中山山山(8篇)、大崗國小(5篇)、賴銘毅助學金(10篇，排除44382)正確串聯", () => {
  const raw = JSON.parse(
    fs.readFileSync(path.join(webDir, "public/dry_run_50.json"), "utf8")
  );
  const passed = (raw.articles || []).filter((a) => a.filter_status === "passed");
  const textOf = (a) => `${a.title || ""} ${a.ai_summary || ""}`;

  // 1. 山山山跨地點系列
  const shanSubset = passed.filter((a) => textOf(a).includes("山山山"));
  const shanStories = computeCuratedMenu(shanSubset, "flagship");
  assert.equal(shanStories.length, 1, "山山山應歸一為 1 條跨年度系列");
  assert.equal(shanStories[0].nodes.length, 8, "山山山應完整納入 8 篇（2022–2026）");

  // 2. 大崗國小魚菜共生合作系列
  const dagangSubset = passed.filter((a) => textOf(a).includes("大崗國小"));
  const dagangStories = computeCuratedMenu(dagangSubset, "flagship");
  assert.equal(dagangStories.length, 1, "大崗國小應歸一為 1 條合作系列");
  assert.equal(dagangStories[0].nodes.length, 5, "大崗國小應完整納入 5 篇（2021–2023）");

  // 3. 賴銘毅助學金系列（排除 44382 傑出校友表揚）
  const laiSubset = passed.filter((a) => textOf(a).includes("賴銘毅"));
  const laiStories = computeCuratedMenu(laiSubset, "flagship");
  assert.equal(laiStories.length, 1, "賴銘毅助學金應歸一為 1 條系列");
  assert.equal(laiStories[0].nodes.length, 10, "賴銘毅助學金應納入 10 篇，排除 44382");
  assert.ok(
    !laiStories[0].nodes.some((n) => n.url.includes("/44382/")),
    "44382 傑出校友表揚不得混入助學金系列"
  );
  const laiReport = evaluateStoryContinuityFrontend(laiStories[0]);
  const laiPersonCheck = laiReport.checks.find((c) => c.key === "person_continuity");
  assert.equal(laiPersonCheck?.status, "有佐證", "賴銘毅助學金跨多年度出現同一具名人物，人物延續應為有佐證");
  assert.ok((laiPersonCheck?.evidenceRefs.length ?? 0) >= 2, "應引用實際命中的多篇新聞");
});

test("反例與對照正例：未來式、目標與否定語境不得誤判為成果有佐證，已完成驗收則應辨識", () => {
  const makeSeries = (suffix) =>
    [2022, 2023, 2024].map((yr, i) => ({
      id: 92000 + i,
      title: `「綠能微電網計畫」${suffix}`,
      ai_summary: `「綠能微電網計畫」${suffix}`,
      published_at: `${yr}-05-01`,
      wp_url: `https://www.week.mcu.edu.tw/${92000 + i}/`,
      campus: "桃園校區",
      filter_status: "passed",
      maturity_score: 4,
      gri_tags: ["GRI 302 能源"],
    }));

  for (const suffix of ["預計明年完成建置", "明年預計節電10%", "未達節電目標"]) {
    const stories = computeCuratedMenu(makeSeries(suffix), "flagship");
    const express = stories.filter((s) => s.track === "express");
    assert.equal(express.length, 0, `後綴「${suffix}」不得進直通車`);
  }

  const positive = computeCuratedMenu(makeSeries("已完成建置並經驗收"), "flagship");
  assert.equal(positive.filter((s) => s.track === "express").length, 1, "已完成建置並經驗收應進入直通車");
});
