# 銘傳大學永續故事孵化器（MCU ESG Story Incubator）— 系統設計文件（SD_DESIGN）

## 1. 系統架構總覽

本系統採用 **Serverless 零月費架構**，分為兩大執行域：
1. **背景資料管線（GitHub Actions + Python 3.11+）：** 定時增量擷取《銘傳一週》WordPress REST API，執行三層漏斗過濾、Gemini 雙軌貼標、HDBSCAN 跨年度聚類、精選圖片 WebP 轉檔，並透過 HTTP API 寫入 Cloudflare D1 與 R2。
2. **前端展示與編輯工作台（Cloudflare Pages + Pages Functions）：** 提供三欄式孵化看板、雙欄故事孵化室、原始語料庫與方法學公開專頁，透過 Pages Functions 直接綁定 D1 與 R2 進行低延遲讀寫。

```mermaid
flowchart LR
    WP["銘傳一週 WP REST API"] -->|"1. 增量擷取 + 規則過濾"| PY["Python Pipeline (GitHub Actions)"]
    PY -->|"2. Gemini Flash + Embedding + HDBSCAN"| AI["Gemini API"]
    PY -->|"3. 精選縮圖 (<50KB WebP) + 純文字快照"| R2["Cloudflare R2"]
    PY -->|"4. 寫入結構化索引與故事線"| D1["Cloudflare D1 (SQLite)"]
    D1 <-->|"Pages Functions (/api/*)"| WEB["Cloudflare Pages (React + Tailwind)"]
    R2 -->|"縮圖讀取"| WEB
```

---

## 2. 三層漏斗資料流設計

### 第一道：零 Token 規則過濾器（`pipeline/wp_fetcher.py`）
- **端點：** `https://www.week.mcu.edu.tw/wp-json/wp/v2/posts`
- **增量水位線：** 讀取 D1 `sync_state` 表的 `wp_last_after`，帶入 `after` 參數；支援抽樣模式（如 `--limit 200`）與全量模式。
- **白名單分類 ID：** `17, 5, 24, 6, 8, 15, 14, 2`
- **黑名單分類 ID：** `21, 22, 4, 16, 1430`（若文章同時包含黑名單分類則嚴格排除）
- **標題關鍵字黑名單：** `活動辦法`, `抽好禮`, `抽平板`, `問卷`, `招生中`, `說明會`, `成發`, `新生盃`, `停水`, `停電`

### 第二道：Gemini Flash 雙軌貼標（`pipeline/ai_analyzer.py`）
- 使用 `google-genai` 搭配 `Pydantic` 強制 Structured Outputs JSON：
  - `campus`: 校區／系所
  - `entities`: 人物、單位、計畫名稱
  - `gri_tags`: GRI 準則標籤（如 `GRI 302 能源`, `GRI 403 職業安全衛生`, `GRI 413 當地社區`）
  - `stars_tags`: AASHE STARS 標籤（如 `AC 課程`, `OP 營運`, `EN 參與`）
  - `ai_summary`: 100 字內客觀摘要
  - `maturity_score`: 單篇永續內化潛力初評（1–5）
  - `is_esg_relevant`: 布林值，未通過則標記 `excluded_ai`

### 第三道：跨年度時間軸聚類（`pipeline/clusterer.py`）
- 對 `passed` 文章使用 `text-embedding-004` 產生向量，以 `hdbscan` 進行語意聚類。
- **成案門檻：** 同一群集須滿足 **年份跨度 $\ge 3$ 年** 且 **文章數 $\ge 3$ 篇**，方建立為 `stories`（初始狀態 `discovered`），並由 Gemini Flash 自動生成暫定標題與「缺口分析與補訪問題清單（`gap_analysis_json`）」。

---

## 3. 編輯狀態機與紅線檢核

```mermaid
stateDiagram-v2
    [*] --> discovered: AI 聚類成案 (>=3年 & >=3篇)
    discovered --> developing: 顧問初篩選中 (initial_screen)
    discovered --> rejected: 判定 C 級或無延續性
    developing --> published: 紅線全過 + 三層核定 (final_approval)
    developing --> rejected: 未過紅線檢核
```

- **紅線檢核一票否決：** 當 `PATCH /api/stories/:id` 請求將 `status` 更新為 `published` 時，後端強制驗證 `is_active === 1 && is_compliant === 1 && is_authorized === 1`，任一為 `0` 則回傳 `400 Bad Request`。

---

## 4. API 契約（Cloudflare Pages Functions）

| Method | Path | 說明 |
| :--- | :--- | :--- |
| `GET` | `/api/stats` | 取得頂部 KPI 戰情數據（語料總數、待初篩、孵化中、已核定 A 級） |
| `GET` | `/api/stories` | 取得故事線列表（支援 `status` 篩選） |
| `GET` | `/api/stories/:id` | 取得單一故事線詳情、關聯文章時間軸與簽核紀錄 |
| `PATCH` | `/api/stories/:id` | 更新故事狀態、五維評分、紅線檢核或新增簽核紀錄 |
| `POST` | `/api/stories/:id/export` | 匯出故事提案包（Markdown 格式下載） |
| `GET` | `/api/articles` | 原始語料庫搜尋與分類／狀態篩選（支援分頁） |
