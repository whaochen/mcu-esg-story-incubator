"""MCU ESG Story Incubator - 背景資料管線主進入點（支援斷點續傳與指定分類抓取）。"""

from __future__ import annotations

import argparse
import json
import os
import uuid
from typing import Any

from ai_analyzer import GeminiAnalyzer, QuotaExhaustedError
from clusterer import cluster_articles
from config import PipelineConfig
from d1_sync import D1Client
from media_handler import R2MediaHandler
from wp_fetcher import fetch_categories, fetch_posts, fetch_total_post_count


def load_story_criteria(criteria_path: str = "story_criteria.json") -> dict[str, Any]:
    """讀取故事熟成評鑑標準設定檔（Governance-as-Config）。"""
    default_criteria: dict[str, Any] = {
        "version": "v1.0",
        "updated_at": "2026-12-05",
        "governance_note": "由永續發展處與校務單位共識訂定，調整門檻參數後重新執行管線即可自動更新故事分類",
        "mature_thresholds": {
            "min_year_span": 3,
            "min_article_count": 3,
            "require_evidence_or_institutionalization": True,
        },
        "incubating_thresholds": {
            "min_article_count": 2,
        },
    }
    if not os.path.exists(criteria_path):
        return default_criteria
    with open(criteria_path, "r", encoding="utf-8") as f:
        return json.load(f)


def build_stories_from_records(
    records: list[dict[str, Any]],
    criteria: dict[str, Any],
) -> list[dict[str, Any]]:
    """依據 checkpoint.jsonl 累計有效永續語料與 story_criteria.json 門檻進行動態聚類與分流。"""
    passed = [r for r in records if r.get("filter_status") == "passed"]
    if not passed:
        return []

    theme_rules = [
        ("indigenous-culture", "原住民與文化共融", "文化傳承與多元共融", ["原住民", "原民", "部落", "族語", "文化祭", "文化傳承"]),
        ("usr-community", "USR 與社區陪伴", "在地關懷與社會實踐", ["社區", "在地", "usr", "地方創生", "伴讀", "志工", "社會實踐", "老街", "gri 413"]),
        ("netzero-circular", "淨零校園與循環減廢", "環境永續與淨零行動", ["淨零", "減碳", "節能", "綠電", "太陽能", "碳盤查", "廢棄物", "生態", "gri 302", "gri 304", "gri 305", "gri 306"]),
        ("cross-edu-global", "跨域永續教育與國際連結", "十力教育與國際視野", ["十力", "課程", "國際", "美國分校", "跨國", "教育", "ac 課程", "gri 404"]),
    ]

    buckets: dict[str, list[dict[str, Any]]] = {r[0]: [] for r in theme_rules}
    buckets["governance-resilience"] = []

    for art in passed:
        tags = (art.get("gri_tags") or []) + (art.get("stars_tags") or [])
        haystack = f"{art.get('title', '')} {art.get('ai_summary', '')} {art.get('campus', '')} {' '.join(tags)}".lower()
        matched = "governance-resilience"
        for tid, _, _, kws in theme_rules:
            if any(kw in haystack for kw in kws):
                matched = tid
                break
        buckets[matched].append(art)

    mature_cfg = criteria.get("mature_thresholds", {})
    inc_cfg = criteria.get("incubating_thresholds", {})
    min_year_span = int(mature_cfg.get("min_year_span", 3))
    min_mature_count = int(mature_cfg.get("min_article_count", 3))
    min_inc_count = int(inc_cfg.get("min_article_count", 2))

    theme_meta = {r[0]: (r[1], r[2]) for r in theme_rules}
    theme_meta["governance-resilience"] = ("校園治理與永續韌性", "校務發展與制度內化")

    stories: list[dict[str, Any]] = []
    for tid, items in buckets.items():
        if len(items) < min_inc_count:
            continue

        sorted_items = sorted(items, key=lambda x: x.get("published_at", ""))
        years = [int(str(x.get("published_at", ""))[:4]) for x in sorted_items if len(str(x.get("published_at", ""))) >= 4]
        year_start = min(years) if years else 2026
        year_end = max(years) if years else 2026
        year_span = year_end - year_start + 1

        is_mature = year_span >= min_year_span and len(sorted_items) >= min_mature_count
        status = "mature" if is_mature else "incubating"
        track = "express" if is_mature else "incubating"

        gri_union = sorted({t for x in sorted_items for t in (x.get("gri_tags") or [])})
        stars_union = sorted({t for x in sorted_items for t in (x.get("stars_tags") or [])})
        campuses = [x.get("campus") for x in sorted_items if x.get("campus")]
        main_campus = max(set(campuses), key=campuses.count) if campuses else "跨校區"

        if is_mature:
            obs = "時間軸與紀實脈絡已臻完整，可作為對外溝通與校務政策對話之基準版本。"
        elif year_span < min_year_span:
            obs = f"時間軸跨度目前為 {year_span} 年（門檻 {min_year_span} 年），期待與業務單位共同串聯後續進展。"
        else:
            obs = "尚缺近年量化成果或利害關係人回饋，適合作為與主責單位交流共創的對話起點。"

        title, subtitle = theme_meta[tid]
        stories.append(
            {
                "id": tid,
                "title": title,
                "subtitle": f"{main_campus} · {subtitle}",
                "campus": main_campus,
                "department": main_campus,
                "lens": "all",
                "status": status,
                "track": track,
                "temperature": 40 if is_mature else 38,
                "yearStart": year_start,
                "yearEnd": year_end,
                "griTags": gri_union[:5],
                "starsTags": stars_union[:4],
                "missingPuzzle": obs,
                "draftExcerpt": sorted_items[-1].get("ai_summary", ""),
                "nodes": [
                    {
                        "year": int(str(x.get("published_at", ""))[:4]) if len(str(x.get("published_at", ""))) >= 4 else 2026,
                        "title": x.get("title", ""),
                        "url": x.get("wp_url", "https://www.week.mcu.edu.tw/"),
                        "excerpt": x.get("ai_summary", ""),
                    }
                    for x in sorted_items
                ],
            }
        )

    return stories


def load_checkpoint(checkpoint_path: str) -> tuple[set[int], list[dict[str, Any]]]:
    """讀取本機 JSONL 斷點進度檔，回傳已處理之 post_id 集合與紀錄。"""
    seen_ids: set[int] = set()
    records: list[dict[str, Any]] = []
    if not os.path.exists(checkpoint_path):
        return seen_ids, records

    with open(checkpoint_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
                if "id" in rec:
                    seen_ids.add(int(rec["id"]))
                    records.append(rec)
            except json.JSONDecodeError:
                continue
    return seen_ids, records


def flush_checkpoint(checkpoint_path: str, batch: list[dict[str, Any]]) -> None:
    """將批次紀錄附加寫入 JSONL 斷點進度檔。"""
    if not batch:
        return
    with open(checkpoint_path, "a", encoding="utf-8") as f:
        for rec in batch:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(f"[Checkpoint] 已存檔 {len(batch)} 筆進度至 {checkpoint_path}")


def run_pipeline(
    limit: int | None = None,
    dry_run: bool = False,
    output_path: str = "dry_run_output.json",
    checkpoint_path: str = "checkpoint.jsonl",
    categories: list[int] | None = None,
    model_override: str | None = None,
    prefilter_only: bool = False,
    batch_size: int = 1,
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
    analyzer = (
        None
        if prefilter_only
        else (
            GeminiAnalyzer(cfg.gemini_api_key, model=model_override or "gemini-3.5-flash-lite")
            if cfg.gemini_api_key
            else None
        )
    )

    seen_ids, existing_records = load_checkpoint(checkpoint_path)
    if seen_ids:
        print(f"[Checkpoint] 偵測到既有進度，將自動跳過已處理的 {len(seen_ids)} 篇文章。")

    after_watermark = d1.get_sync_state("wp_last_after") if d1 else None
    print(f"[1/4] 開始擷取《銘傳一週》WP API（categories={categories or '白名單'}, after={after_watermark}, limit={limit}）...")
    raw_articles = fetch_posts(after=after_watermark, limit=limit, categories=categories, skip_ids=seen_ids)
    print(f"      共擷取 {len(raw_articles)} 篇。")

    passed_articles: list[dict[str, Any]] = []
    dry_run_records: list[dict[str, Any]] = list(existing_records) if dry_run else []
    dry_run_stories: list[dict[str, Any]] = []
    pending_checkpoint: list[dict[str, Any]] = []
    token_totals = {"prompt_tokens": 0, "candidates_tokens": 0, "total_tokens": 0}

    if prefilter_only:
        excluded_new = sum(1 for a in raw_articles if a.filter_status != "passed")
        remaining_for_ai = sum(1 for a in raw_articles if a.filter_status == "passed")
        print(f"[加速器 1｜前置規則過濾] 本次排除雜訊 {excluded_new} 篇，剩餘待 AI 判讀 {remaining_for_ai} 篇。")

    if analyzer and batch_size > 1 and not prefilter_only:
        ai_candidates = [a for a in raw_articles if a.id not in seen_ids and a.filter_status == "passed"]
        for i in range(0, len(ai_candidates), batch_size):
            chunk = ai_candidates[i : i + batch_size]
            payload = [
                {"id": a.id, "title": a.title, "content": a.plain_text[:1200]}
                for a in chunk
            ]
            try:
                results, tokens = analyzer.analyze_batch(payload)
            except QuotaExhaustedError as exc:
                print(f"[Quota] 偵測到 Gemini 每日配額上限 ({exc})，優雅停止本次批次分析並保留既有進度。")
                break
            for k in token_totals:
                token_totals[k] += tokens[k]
            res_map = {r.id: r for r in results}
            for art in chunk:
                r = res_map.get(art.id)
                if not r:
                    continue
                gri_list = [t.value for t in r.gri_tags]
                stars_list = [t.value for t in r.stars_tags]
                final_status = "passed" if r.is_esg_relevant else "excluded_ai"
                rec = {
                    "id": art.id,
                    "title": art.title,
                    "published_at": art.published_at,
                    "wp_url": art.wp_url,
                    "filter_status": final_status,
                    "campus": r.campus,
                    "lens": r.lens.value,
                    "gri_tags": gri_list,
                    "stars_tags": stars_list,
                    "maturity_score": r.maturity_score,
                    "ai_summary": r.ai_summary,
                }
                pending_checkpoint.append(rec)
                if dry_run:
                    dry_run_records.append(rec)
                if final_status == "passed":
                    passed_articles.append(
                        {
                            "id": art.id,
                            "title": art.title,
                            "published_at": art.published_at,
                            "publish_year": art.publish_year,
                            "ai_summary": r.ai_summary,
                            "gri_tags": gri_list,
                            "stars_tags": stars_list,
                            "featured_image_url": art.featured_image_url,
                        }
                    )
            if len(pending_checkpoint) >= 50:
                flush_checkpoint(checkpoint_path, pending_checkpoint)
                pending_checkpoint.clear()
        raw_articles = []

    for art in raw_articles:
        if art.id in seen_ids:
            continue

        if art.filter_status != "passed":
            rec = {
                "id": art.id,
                "title": art.title,
                "published_at": art.published_at,
                "wp_url": art.wp_url,
                "filter_status": "excluded_rule",
            }
            pending_checkpoint.append(rec)
            if dry_run:
                dry_run_records.append(rec)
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
            if len(pending_checkpoint) >= 50:
                flush_checkpoint(checkpoint_path, pending_checkpoint)
                pending_checkpoint.clear()
            continue

        if not analyzer:
            continue

        try:
            analysis, tokens = analyzer.analyze_article(art.title, art.plain_text)
        except QuotaExhaustedError as exc:
            print(f"[Quota] 偵測到 Gemini 每日配額上限 ({exc})，優雅停止本次 AI 分析並保留既有進度。")
            break
        for k in token_totals:
            token_totals[k] += tokens[k]

        gri_list = [t.value for t in analysis.gri_tags]
        stars_list = [t.value for t in analysis.stars_tags]
        final_status = "passed" if analysis.is_esg_relevant else "excluded_ai"
        snapshot_key = r2.upload_text_snapshot(art.id, art.plain_text) if r2 else ""

        rec = {
            "id": art.id,
            "title": art.title,
            "published_at": art.published_at,
            "wp_url": art.wp_url,
            "filter_status": final_status,
            "campus": analysis.campus,
            "lens": analysis.lens.value,
            "gri_tags": gri_list,
            "stars_tags": stars_list,
            "maturity_score": analysis.maturity_score,
            "ai_summary": analysis.ai_summary,
        }
        pending_checkpoint.append(rec)
        if dry_run:
            dry_run_records.append(rec)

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
                    json.dumps(gri_list, ensure_ascii=False),
                    json.dumps(stars_list, ensure_ascii=False),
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
                    "gri_tags": gri_list,
                    "stars_tags": stars_list,
                    "featured_image_url": art.featured_image_url,
                }
            )

        # 每完成 50 篇文章自動存檔至本機 JSONL
        if len(pending_checkpoint) >= 50:
            flush_checkpoint(checkpoint_path, pending_checkpoint)
            pending_checkpoint.clear()

    if pending_checkpoint:
        flush_checkpoint(checkpoint_path, pending_checkpoint)
        pending_checkpoint.clear()

    print(f"[2/4] 通過第二道 AI 雙軌貼標：{len(passed_articles)} 篇。")

    if analyzer and len(passed_articles) >= 3:
        print("[3/4] 執行 Text Embedding + HDBSCAN 跨年度聚類...")
        try:
            texts = [f"{a['title']}\n{a['ai_summary']}" for a in passed_articles]
            embeddings = analyzer.embed_texts(texts)
        except QuotaExhaustedError as exc:
            print(f"[Quota] 聚類階段遇到配額上限 ({exc})，略過本次聚類，保留已貼標資料。")
            embeddings = []
        clusters = cluster_articles(passed_articles, embeddings) if embeddings else []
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

            if dry_run:
                dry_run_stories.append(
                    {
                        "id": story_id,
                        "title": gap.suggested_title,
                        "subtitle": f"{gap.campus_dept} · 跨年度永續實證",
                        "campus": gap.campus_dept or "跨校區",
                        "department": gap.campus_dept or "跨院系",
                        "lens": "all",
                        "track": "incubating",
                        "temperature": 38,
                        "yearStart": cl.year_start,
                        "yearEnd": cl.year_end,
                        "griTags": gri_union,
                        "starsTags": stars_union,
                        "missingPuzzle": "、".join(gap.missing_evidence) if gap.missing_evidence else "待補齊量化數據或訪談紀錄",
                        "draftExcerpt": " ".join(art_map[aid]["ai_summary"] for aid in cl.article_ids[:2]),
                        "nodes": [
                            {
                                "year": art_map[aid]["publish_year"],
                                "title": art_map[aid]["title"],
                                "url": art_map[aid].get("wp_url", "https://www.week.mcu.edu.tw/"),
                                "excerpt": art_map[aid]["ai_summary"],
                            }
                            for aid in cl.article_ids
                        ],
                    }
                )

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
        # 依 id 去重，確保累計統計精確
        dedup_map: dict[int, dict[str, Any]] = {}
        for r in dry_run_records:
            if "id" in r:
                dedup_map[int(r["id"])] = r
        deduped_records = list(dedup_map.values())
        total_passed = sum(1 for r in deduped_records if r.get("filter_status") == "passed")
        corpus_total = fetch_total_post_count(20561)
        criteria = load_story_criteria()
        computed_stories = build_stories_from_records(deduped_records, criteria)
        final_stories = computed_stories if computed_stories else dry_run_stories
        summary = {
            "corpus_total": corpus_total,
            "total_fetched": len(deduped_records),
            "passed_ai": total_passed,
            "token_usage": token_totals,
            "criteria": criteria,
            "stories": final_stories,
            "articles": deduped_records,
        }
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(summary, f, ensure_ascii=False, indent=2)
        print(f"[Dry Run] 已輸出結果至 {output_path}（母體 {corpus_total} / 累計盤點 {len(deduped_records)} / 有效 {total_passed} / 故事線 {len(final_stories)}），Token 消耗：{token_totals}")

    if d1 and raw_articles:
        latest_date = max(a.published_at for a in raw_articles if a.published_at)
        d1.set_sync_state("wp_last_after", latest_date)
        print(f"[4/4] 已更新增量水位線 wp_last_after = {latest_date}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="MCU ESG Story Incubator Pipeline")
    parser.add_argument("--list-categories", action="store_true", help="列出《銘傳一週》WP API 所有分類 ID 與文章數")
    parser.add_argument("--category", type=str, default=None, help="指定抓取分類 ID（可用逗號分隔，例如 14,15）")
    parser.add_argument("--limit", type=int, default=None, help="抽樣驗證篇數上限（例如 50）")
    parser.add_argument("--dry-run", action="store_true", help="僅執行擷取與 AI 分析，不寫入 D1/R2，並輸出本機 JSON")
    parser.add_argument("--output", type=str, default="dry_run_output.json", help="Dry Run 輸出 JSON 路徑")
    parser.add_argument("--checkpoint", type=str, default="checkpoint.jsonl", help="斷點續傳 JSONL 進度檔路徑")
    parser.add_argument("--model", type=str, default=None, help="覆寫預設 Gemini 模型名稱（預設 gemini-3.5-flash-lite）")
    parser.add_argument("--prefilter-only", action="store_true", help="加速器 1：僅執行前置規則過濾（零 AI 成本）並寫入 checkpoint.jsonl")
    parser.add_argument("--batch-size", type=int, default=1, help="加速器 2：單次 Gemini 請求打包篇數（建議本地衝刺設為 10）")
    args = parser.parse_args()

    if args.list_categories:
        cats = fetch_categories()
        print(f"{'ID':>6} | {'文章數':>6} | 分類名稱")
        print("-" * 40)
        for c in cats:
            print(f"{c['id']:>6} | {c['count']:>6} | {c['name']}")
    else:
        cat_ids = [int(x.strip()) for x in args.category.split(",") if x.strip()] if args.category else None
        run_pipeline(
            limit=args.limit,
            dry_run=args.dry_run,
            output_path=args.output,
            checkpoint_path=args.checkpoint,
            categories=cat_ids,
            model_override=args.model,
            prefilter_only=args.prefilter_only,
            batch_size=args.batch_size,
        )
