"""第三道：Text Embedding + HDBSCAN 跨年度故事線聚類。"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import hdbscan
import numpy as np


@dataclass
class StoryCluster:
    cluster_id: int
    article_ids: list[int]
    year_start: int
    year_end: int

    @property
    def year_span(self) -> int:
        return self.year_end - self.year_start + 1


def cluster_articles(
    articles: list[dict[str, Any]],
    embeddings: list[list[float]],
    min_cluster_size: int = 3,
    min_year_span: int = 3,
) -> list[StoryCluster]:
    """
    對通過第二道 AI 篩選的文章執行 HDBSCAN 聚類。
    僅保留「跨度 >= 3 年且報導 >= 3 篇」之候選故事線（依據 SA_SPEC 4.1）。
    """
    if len(articles) < min_cluster_size or len(articles) != len(embeddings):
        return []

    matrix = np.array(embeddings, dtype=np.float32)
    clusterer = hdbscan.HDBSCAN(
        min_cluster_size=min_cluster_size,
        metric="euclidean",
        cluster_selection_method="eom",
        allow_single_cluster=True,
    )
    labels = clusterer.fit_predict(matrix)

    groups: dict[int, list[dict[str, Any]]] = {}
    for article, label in zip(articles, labels):
        if label == -1:
            continue
        groups.setdefault(int(label), []).append(article)

    valid_clusters: list[StoryCluster] = []
    for cid, items in groups.items():
        if len(items) < min_cluster_size:
            continue
        years = [int(a["publish_year"]) for a in items if a.get("publish_year")]
        if not years:
            continue
        year_start, year_end = min(years), max(years)
        if (year_end - year_start + 1) < min_year_span:
            continue

        sorted_items = sorted(items, key=lambda x: x.get("published_at", ""))
        valid_clusters.append(
            StoryCluster(
                cluster_id=cid,
                article_ids=[int(a["id"]) for a in sorted_items],
                year_start=year_start,
                year_end=year_end,
            )
        )

    return valid_clusters
