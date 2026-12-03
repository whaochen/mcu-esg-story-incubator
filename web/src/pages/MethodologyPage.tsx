export function MethodologyPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
        <h1 className="text-2xl font-bold">方法學與 AI 技術公開專頁（Methodology）</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          本系統嚴格遵守「零月費、MRV 可溯源、人機協作治理（Human-in-the-Loop）」三大原則，公開所有資料管線與 AI 篩選邏輯。
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <h2 className="text-lg font-semibold">三層漏斗資料管線</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
          <li><strong>第一道（零 Token 規則過濾）：</strong>透過 WordPress REST API 增量水位線擷取白名單分類，並排除活動公告、抽獎與停水電等雜訊。</li>
          <li><strong>第二道（Gemini Flash 雙軌貼標）：</strong>強制使用 Pydantic Structured Outputs 進行 NER 實體擷取、GRI 與 AASHE STARS 雙軌對齊。</li>
          <li><strong>第三道（Embeddings + HDBSCAN 聚類）：</strong>計算語意向量並執行時間軸聚類，僅保留「跨度 &ge; 3 年且報導 &ge; 3 篇」之候選故事線。</li>
        </ol>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <h2 className="text-lg font-semibold">六大 AI 核心技術與 MRV 治理邊界</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {[
            ["NER 實體擷取", "自動識別校區、系所、師長與永續計畫名稱。"],
            ["Few-Shot 雙軌分類", "同步對齊 GRI 準則與 AASHE STARS 評鑑指標。"],
            ["Embeddings + HDBSCAN", "無監督跨年度語意聚類，挖掘長期內化習慣。"],
            ["知識圖譜（Phase 2 預留）", "串聯跨院系與社區夥伴之永續影響力網絡。"],
            ["LLM-as-a-Judge", "五維成熟度初評與 MRV 證據缺口診斷。"],
            ["RAG 溯源（MRV 邊界）", "每筆節點強制綁定《銘傳一週》原始 URL，AI 無最終核定權。"],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
