-- 銘傳大學永續故事孵化器（MCU ESG Story Incubator）
-- Cloudflare D1 (SQLite) Schema

PRAGMA foreign_keys = ON;

-- 1. 原始語料索引表
CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY,                 -- 對應 WordPress post.id
    wp_url TEXT NOT NULL UNIQUE,            -- 《銘傳一週》原始 URL（MRV 強制綁定）
    title TEXT NOT NULL,
    published_at TEXT NOT NULL,             -- ISO 8601 日期字串
    publish_year INTEGER NOT NULL,
    category_ids TEXT NOT NULL DEFAULT '[]',-- JSON 陣列，如 [17, 15]
    campus TEXT DEFAULT '',                 -- 校區／系所（NER 擷取）
    entities_json TEXT DEFAULT '{}',        -- NER 實體（人物、單位、計畫）
    gri_tags TEXT NOT NULL DEFAULT '[]',    -- JSON 陣列
    stars_tags TEXT NOT NULL DEFAULT '[]',  -- JSON 陣列
    ai_summary TEXT DEFAULT '',
    maturity_score INTEGER DEFAULT 0,       -- 單篇成熟度初評 (1-5)
    r2_snapshot_key TEXT DEFAULT '',        -- R2 純文字冷備份路徑
    r2_thumb_key TEXT DEFAULT '',           -- R2 600px WebP 縮圖路徑
    filter_status TEXT NOT NULL DEFAULT 'passed', -- passed | excluded_rule | excluded_ai
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_articles_year ON articles(publish_year);
CREATE INDEX IF NOT EXISTS idx_articles_filter_status ON articles(filter_status);

-- 2. 孵化故事線主表
CREATE TABLE IF NOT EXISTS stories (
    id TEXT PRIMARY KEY,                    -- UUID 或語意化 Slug
    title TEXT NOT NULL,                    -- 暫定／核定故事名稱
    campus_dept TEXT DEFAULT '',            -- 主要校區／系所
    status TEXT NOT NULL DEFAULT 'discovered', -- discovered | developing | published | rejected
    year_start INTEGER NOT NULL,
    year_end INTEGER NOT NULL,
    article_count INTEGER NOT NULL DEFAULT 0,
    gri_tags TEXT NOT NULL DEFAULT '[]',
    stars_tags TEXT NOT NULL DEFAULT '[]',
    -- 五維評分（每項 1-5 分，滿分 25 分）
    score_time_depth INTEGER NOT NULL DEFAULT 1,
    score_institutionalization INTEGER NOT NULL DEFAULT 1,
    score_tension INTEGER NOT NULL DEFAULT 1,
    score_human_legacy INTEGER NOT NULL DEFAULT 1,
    score_mrv_evidence INTEGER NOT NULL DEFAULT 1,
    total_score INTEGER NOT NULL DEFAULT 5,
    -- 紅線檢核（0 = false, 1 = true；任一為 0 禁止轉為 published）
    is_active INTEGER NOT NULL DEFAULT 0,
    is_compliant INTEGER NOT NULL DEFAULT 0,
    is_authorized INTEGER NOT NULL DEFAULT 0,
    -- AI 缺口分析與補訪問題清單
    gap_analysis_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stories_status ON stories(status);
CREATE INDEX IF NOT EXISTS idx_stories_total_score ON stories(total_score DESC);

-- 3. 故事線與文章多對多關聯表
CREATE TABLE IF NOT EXISTS story_articles (
    story_id TEXT NOT NULL,
    article_id INTEGER NOT NULL,
    timeline_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (story_id, article_id),
    FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE,
    FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
);

-- 4. 三層簽核與編輯歷程表
CREATE TABLE IF NOT EXISTS review_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    story_id TEXT NOT NULL,
    stage TEXT NOT NULL,                    -- initial_screen | developing_edit | final_approval
    reviewer TEXT NOT NULL,
    action TEXT NOT NULL,                   -- approve | request_changes | reject | comment
    comment TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_review_logs_story ON review_logs(story_id);

-- 5. 增量擷取水位線與管線狀態表
CREATE TABLE IF NOT EXISTS sync_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
