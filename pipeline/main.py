"""MCU ESG Story Incubator - 背景資料管線主進入點。"""

from __future__ import annotations

import argparse
import json
import uuid
from typing import Any

from ai_analyzer import GeminiAnalyzer
from clusterer import cluster_articles
from config import PipelineConfig
from d1_sync import D1Client
from media_handler import R2MediaHandler
from wp_fetcher import fetch_posts


def run_pipeline(
    limit: int | None = None,
    dry_run: bool = False,
    output_path: str = "dry_run_output.json",
) -> None:
    cfg = PipelineConfig.from_env()
    d1 = None if dry_run else D1Client(cfg.cf_account_id, cfg.d1_database_id, cfg.cf_api_token)
    r2 = (
        None
        if (dry_run or not cfg.r2_access_key_id)
        else R2MediaHandler(
            cfg.r2_bucket_name, cfg.r2_endpoint_url, cfg.r2_access_key_id, cfg.r2_secret_access_key
        )
    )
    analyzer = GeminiAnalyzer(cfg.gemini_api_key) if cfg.gemini_api_key else None

    after_watermark = d1.get_sync_state("wp_last_after") if d1 else None
    print(f"[1/4] 開始擷取《銘傳一週》WP API（after={after_watermark}, limit={limit}）...")
    raw_articles = fetch_posts(after=after_watermark, limit=limit)
    print(f"      共擷取 {len(raw_articles)} 篇。")

    passed_articles: list[dict[str, Any]] = []
    dry_run_records: list[dict[str, Any]] = []
    token_totals = {"prompt_tokens": 0, "candidates_tokens": 0, "total_tokens": 0}

    for art in raw_articles:
        if art.filter_status != "passed":
            if dry_run:
                dry_run_records.append(
                    {
                        "id": art.id,
                        "title": art.title,
                        "published_at": art.published_at,
                        "wp_url": art.wp_url,
                        "filter_status": "excluded_rule",
                    }
                )
            if d1:
                d1.execute(
                    """
                    INSERT OR IGNORE INTO articles
                    (id, wp_url, title, published_at, publish_year, category_ids, filter_status)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    [
                        art.id,
                        art.wp_url,
                        art.title,
                        art.published_at,
                        art.publish_year,
                        json.dumps(art.category_ids),
                        "excluded_rule",
                    ],
                )
            continue

        if not analyzer:
            continue

        analysis, tokens = analyzer.analyze_article(art.title, art.plain_text)
        for k in token_totals:
            token_totals[k] += tokens[k]
        final_status = "passed" if analysis.is_esg_relevant else "excluded_ai"
        snapshot_key = r2.upload_text_snapshot(art.id, art.plain_text) if r2 else ""

        if dry_run:
            dry_run_records.append(
                {
                    "id": art.id,
                    "title": art.title,
                    "published_at": art.published_at,
                    "wp_url": art.wp_url,
                    "filter_status": final_status,
                    "campus": analysis.campus,
                    "gri_tags": analysis.gri_tags,
                    "stars_tags": analysis.stars_tags,
                    "maturity_score": analysis.maturity_score,
                    "ai_summary": analysis.ai_summary,
                }
            )

        if d1:
            d1.execute(
                """
                INSERT INTO articles (
                    id, wp_url, title, published_at, publish_year, category_ids,
                    campus, entities_json, gri_tags, stars_tags, ai_summary,
                    maturity_score, r2_snapshot_key, filter_status, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
                ON CONFLICT(id) DO UPDATE SET
                    campus = excluded.campus,
                    entities_json = excluded.entities_json,
                    gri_tags = excluded.gri_tags,
                    stars_tags = excluded.stars_tags,
                    ai_summary = excluded.ai_summary,
                    maturity_score = excluded.maturity_score,
                    filter_status = excluded.filter_status,
                    updated_at = datetime('now')
                """,
                [
                    art.id,
                    art.wp_url,
                    art.title,
                    art.published_at,
                    art.publish_year,
                    json.dumps(art.category_ids),
                    analysis.campus,
                    analysis.entities.model_dump_json(),
                    json.dumps(analysis.gri_tags, ensure_ascii=False),
                    json.dumps(analysis.stars_tags, ensure_ascii=False),
                    analysis.ai_summary,
                    analysis.maturity_score,
                    snapshot_key,
                    final_status,
                ],
            )

        if final_status == "passed":
            passed_articles.append(
                {
                    "id": art.id,
                    "title": art.title,
                    "published_at": art.published_at,
                    "publish_year": art.publish_year,
                    "ai_summary": analysis.ai_summary,
                    "gri_tags": analysis.gri_tags,
                    "stars_tags": analysis.stars_tags,
                    "featured_image_url": art.featured_image_url,
                }
            )

    print(f"[2/4] 通過第二道 AI 雙軌貼標：{len(passed_articles)} 篇。")

    if analyzer and len(passed_articles) >= 3:
        print("[3/4] 執行 Text Embedding + HDBSCAN 跨年度聚類...")
        texts = [f"{a['title']}\n{a['ai_summary']}" for a in passed_articles]
        embeddings = analyzer.embed_texts(texts)
        clusters = cluster_articles(passed_articles, embeddings)
        print(f"      發現 {len(clusters)} 個符合「>=3 年且 >=3 篇」之候選故事線。")

        art_map = {a["id"]: a for a in passed_articles}
        for cl in clusters:
            brief = [
                {
                    "published_at": art_map[aid]["published_at"],
                    "title": art_map[aid]["title"],
                    "summary": art_map[aid]["ai_summary"],
                }
                for aid in cl.article_ids
            ]
            gap = analyzer.generate_story_gap_analysis(brief)
            story_id = f"story-{uuid.uuid4().hex[:8]}"
            gri_union = sorted({t for aid in cl.article_ids for t in art_map[aid]["gri_tags"]})
            stars_union = sorted({t for aid in cl.article_ids for t in art_map[aid]["stars_tags"]})

            if d1:
                d1.execute(
                    """
                    INSERT INTO stories (
                        id, title, campus_dept, status, year_start, year_end,
                        article_count, gri_tags, stars_tags, gap_analysis_json
                    ) VALUES (?, ?, ?, 'discovered', ?, ?, ?, ?, ?, ?)
                    """,
                    [
                        story_id,
                        gap.suggested_title,
                        gap.campus_dept,
                        cl.year_start,
                        cl.year_end,
                        len(cl.article_ids),
                        json.dumps(gri_union, ensure_ascii=False),
                        json.dumps(stars_union, ensure_ascii=False),
                        gap.model_dump_json(),
                    ],
                )
                for idx, aid in enumerate(cl.article_ids):
                    d1.execute(
                        "INSERT OR IGNORE INTO story_articles (story_id, article_id, timeline_order) VALUES (?, ?, ?)",
                        [story_id, aid, idx],
                    )
                    img_url = art_map[aid].get("featured_image_url")
                    if r2 and img_url:
                        thumb_key = r2.upload_webp_thumbnail(aid, img_url)
                        d1.execute("UPDATE articles SET r2_thumb_key = ? WHERE id = ?", [thumb_key, aid])

    if dry_run:
        summary = {
            "total_fetched": len(raw_articles),
            "passed_ai": len(passed_articles),
            "token_usage": token_totals,
            "articles": dry_run_records,
        }
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(summary, f, ensure_ascii=False, indent=2)
        print(f"[Dry Run] 已輸出結果至 {output_path}，Token 消耗：{token_totals}")

    if d1 and raw_articles:
        latest_date = max(a.published_at for a in raw_articles if a.published_at)
        d1.set_sync_state("wp_last_after", latest_date)
        print(f"[4/4] 已更新增量水位線 wp_last_after = {latest_date}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="MCU ESG Story Incubator Pipeline")
    parser.add_argument("--limit", type=int, default=None, help="抽樣驗證篇數上限（例如 50）")
    parser.add_argument("--dry-run", action="store_true", help="僅執行擷取與 AI 分析，不寫入 D1/R2，並輸出本機 JSON")
    parser.add_argument("--output", type=str, default="dry_run_output.json", help="Dry Run 輸出 JSON 路徑")
    args = parser.parse_args()
    run_pipeline(limit=args.limit, dry_run=args.dry_run, output_path=args.output)
