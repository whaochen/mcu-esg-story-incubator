"""單元測試：第一道零 Token 規則過濾與 HDBSCAN 跨年度門檻。"""

from clusterer import cluster_articles
from wp_fetcher import apply_rule_filter


def test_apply_rule_filter_whitelist_pass():
    assert apply_rule_filter("銘傳大學推動綠色校園太陽能建置", [17, 15]) == "passed"


def test_apply_rule_filter_blacklist_category():
    # 即使包含白名單 17，只要含黑名單 21（活動連線）即排除
    assert apply_rule_filter("永續週活動", [17, 21]) == "excluded_rule"


def test_apply_rule_filter_blacklist_keyword():
    assert apply_rule_filter("填問卷抽好禮！歡迎參加", [17]) == "excluded_rule"


def test_cluster_articles_requires_three_years_and_three_articles():
    articles = [
        {"id": 1, "publish_year": 2020, "published_at": "2020-05-01"},
        {"id": 2, "publish_year": 2022, "published_at": "2022-05-01"},
        {"id": 3, "publish_year": 2024, "published_at": "2024-05-01"},
        {"id": 4, "publish_year": 2024, "published_at": "2024-06-01"},
    ]
    # 兩組高度相近的向量，但只有前 3 篇跨度 >= 3 年
    embeddings = [
        [1.0, 0.0, 0.0],
        [0.99, 0.01, 0.0],
        [0.98, 0.02, 0.0],
        [0.97, 0.03, 0.0],
    ]
    clusters = cluster_articles(articles, embeddings, min_cluster_size=3, min_year_span=3)
    assert len(clusters) == 1
    assert clusters[0].year_start == 2020
    assert clusters[0].year_end == 2024
