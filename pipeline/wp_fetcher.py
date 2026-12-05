"""第一道：WordPress REST API 增量擷取與零 Token 規則過濾器。"""

from __future__ import annotations

import html
from dataclasses import dataclass
from typing import Any

import httpx
from bs4 import BeautifulSoup

from config import (
    BLACKLIST_CATEGORY_IDS,
    BLACKLIST_TITLE_KEYWORDS,
    WHITELIST_CATEGORY_IDS,
    WP_API_BASE,
)


@dataclass
class RawArticle:
    id: int
    wp_url: str
    title: str
    published_at: str
    publish_year: int
    category_ids: list[int]
    plain_text: str
    featured_image_url: str | None
    filter_status: str  # "passed" | "excluded_rule"


def clean_html_to_text(raw_html: str) -> str:
    """將 WordPress HTML 內文轉為純文字。"""
    soup = BeautifulSoup(raw_html or "", "html.parser")
    text = soup.get_text(separator="\n", strip=True)
    return html.unescape(text)


def apply_rule_filter(
    title: str,
    category_ids: list[int],
    custom_whitelist: set[int] | None = None,
) -> str:
    """執行第一道零 Token 規則過濾，回傳 'passed' 或 'excluded_rule'。"""
    cat_set = set(category_ids)
    if cat_set & BLACKLIST_CATEGORY_IDS:
        return "excluded_rule"
    whitelist = custom_whitelist if custom_whitelist is not None else set(WHITELIST_CATEGORY_IDS)
    if not (cat_set & whitelist):
        return "excluded_rule"
    for kw in BLACKLIST_TITLE_KEYWORDS:
        if kw in title:
            return "excluded_rule"
    return "passed"


def fetch_total_post_count(baseline: int = 20561) -> int:
    """向《銘傳一週》WP REST API 查詢目前全站公開文章總數（以 20,561 作為啟動基準保底）。"""
    try:
        with httpx.Client(timeout=15.0, follow_redirects=True) as client:
            resp = client.get(WP_API_BASE, params={"per_page": 1})
            resp.raise_for_status()
            total = int(resp.headers.get("X-WP-Total", str(baseline)))
            return max(baseline, total)
    except Exception:
        return baseline


def fetch_categories() -> list[dict[str, Any]]:
    """列出《銘傳一週》WordPress API 的所有分類 ID、名稱與文章數。"""
    cat_url = WP_API_BASE.replace("/posts", "/categories")
    categories: list[dict[str, Any]] = []
    page = 1
    with httpx.Client(timeout=30.0, follow_redirects=True) as client:
        while True:
            resp = client.get(cat_url, params={"per_page": 100, "page": page})
            if resp.status_code == 400:
                break
            resp.raise_for_status()
            items = resp.json()
            if not items:
                break
            for item in items:
                categories.append(
                    {
                        "id": item["id"],
                        "name": html.unescape(item.get("name", "")),
                        "count": item.get("count", 0),
                    }
                )
            total_pages = int(resp.headers.get("X-WP-TotalPages", "1"))
            if page >= total_pages:
                break
            page += 1
    return sorted(categories, key=lambda x: x["count"], reverse=True)


def extract_featured_image(post: dict[str, Any]) -> str | None:
    """從 _embedded 中擷取精選圖片 URL。"""
    embedded = post.get("_embedded", {})
    media_list = embedded.get("wp:featuredmedia", [])
    if media_list and isinstance(media_list, list):
        first = media_list[0]
        if isinstance(first, dict):
            return first.get("source_url")
    return None


def fetch_posts(
    after: str | None = None,
    limit: int | None = None,
    per_page: int = 50,
    categories: list[int] | None = None,
    skip_ids: set[int] | None = None,
) -> list[RawArticle]:
    """從《銘傳一週》WP REST API 增量拉取白名單或指定分類文章（自動跳過 skip_ids）。"""
    articles: list[RawArticle] = []
    page = 1
    target_cats = categories if categories else list(WHITELIST_CATEGORY_IDS)
    categories_param = ",".join(str(c) for c in target_cats)
    custom_wl = set(categories) if categories else None
    skipped = skip_ids or set()

    with httpx.Client(timeout=30.0, follow_redirects=True) as client:
        while True:
            params: dict[str, Any] = {
                "categories": categories_param,
                "per_page": per_page,
                "page": page,
                "orderby": "date",
                "order": "asc" if after else "desc",
                "_embed": "wp:featuredmedia",
            }
            if after:
                params["after"] = after

            resp = client.get(WP_API_BASE, params=params)
            if resp.status_code == 400:
                break
            resp.raise_for_status()

            posts = resp.json()
            if not posts:
                break

            for post in posts:
                post_id = int(post["id"])
                if post_id in skipped:
                    continue
                title = clean_html_to_text(post.get("title", {}).get("rendered", ""))
                published_at = post.get("date", "")
                publish_year = int(published_at[:4]) if len(published_at) >= 4 else 0
                category_ids = post.get("categories", [])
                content_html = post.get("content", {}).get("rendered", "")
                plain_text = clean_html_to_text(content_html)
                status = apply_rule_filter(title, category_ids, custom_whitelist=custom_wl)

                articles.append(
                    RawArticle(
                        id=int(post["id"]),
                        wp_url=post.get("link", ""),
                        title=title,
                        published_at=published_at,
                        publish_year=publish_year,
                        category_ids=category_ids,
                        plain_text=plain_text,
                        featured_image_url=extract_featured_image(post),
                        filter_status=status,
                    )
                )
                if limit and len(articles) >= limit:
                    return articles

            total_pages = int(resp.headers.get("X-WP-TotalPages", "1"))
            if page >= total_pages:
                break
            page += 1

    return articles
