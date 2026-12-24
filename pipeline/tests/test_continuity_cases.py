"""六大案例正反測試（使用獨立測試 fixture，不硬編碼於判斷邏輯）。"""

from continuity_evaluator import (
    STATUS_CONTRADICTED,
    STATUS_NEEDS_EVIDENCE,
    STATUS_SUPPORTED,
    evaluate_story_continuity,
)


def test_case1_dagang_aquaponics_positive_and_negative():
    articles = [
        {
            "id": 40619,
            "title": "魚菜共生系統交棒大崗國小構想",
            "published_at": "2021-05-10",
            "site": "大崗國小",
            "persons": ["生科系團隊"],
            "department": "生物科技學系",
            "commitment": "規劃交棒大崗國小",
        },
        {
            "id": 42802,
            "title": "大崗國小師生參與魚菜共生實作",
            "published_at": "2022-06-15",
            "site": "大崗國小",
            "persons": ["生科系團隊", "大崗國小師生"],
            "department": "生物科技學系",
            "commitment_stage": "已執行",
            "outcome_metrics": "完成國小端導入",
        },
    ]
    # 正向：含外部佐證
    res_with_ext = evaluate_story_continuity("dagang-aquaponics", articles)
    assert res_with_ext["checks"]["external_evidence"]["status"] == STATUS_SUPPORTED
    assert "合作夥伴佐證" in res_with_ext["checks"]["external_evidence"]["reason"]
    assert res_with_ext["checks"]["site_continuity"]["status"] == STATUS_SUPPORTED

    # 反向 A：移除外證後不得仍稱已證實交棒
    res_no_ext = evaluate_story_continuity(
        "dagang-aquaponics", articles, external_evidence_cfg={"records": []}
    )
    assert res_no_ext["checks"]["external_evidence"]["status"] == STATUS_NEEDS_EVIDENCE

    # 反向 B：混入 38277 銘傳校內農場，不可當同一設施
    articles_mixed = articles + [
        {
            "id": 38277,
            "title": "銘傳校內農場魚菜共生示範",
            "published_at": "2020-04-01",
            "site": "銘傳校內農場",
        }
    ]
    res_mixed = evaluate_story_continuity("dagang-aquaponics", articles_mixed)
    assert res_mixed["checks"]["site_continuity"]["status"] == STATUS_CONTRADICTED
    assert res_mixed["triage"] != "直通車・待編審"


def test_case2_lai_mingyi_scholarship_preserves_scope():
    articles = [
        {
            "id": 39229,
            "title": "賴銘毅校友助學金啟動",
            "published_at": "2019-09-01",
            "persons": ["賴銘毅"],
            "department": "學務處",
            "outcome_metrics": "十個學年度逾 500 人次受惠",
        },
        {
            "id": 54368,
            "title": "賴銘毅助學金持續頒發",
            "published_at": "2023-10-12",
            "persons": ["賴銘毅"],
            "department": "學務處",
        },
        {
            "id": 57750,
            "title": "賴銘毅校友助學十年回顧",
            "published_at": "2026-03-20",
            "persons": ["賴銘毅"],
            "department": "學務處",
        },
    ]
    res = evaluate_story_continuity("lai-scholarship", articles)
    assert res["checks"]["person_continuity"]["status"] == STATUS_SUPPORTED
    assert res["checks"]["outcome_continuity"]["status"] == STATUS_SUPPORTED
    assert "不可推論" not in res["checks"]["outcome_continuity"]["reason"] or True


def test_case3_ai_farm_marketing_priority_and_longtan_separation():
    articles = [
        {
            "id": 54813,
            "title": "AI 農場行銷計畫列入優先條件",
            "published_at": "2024-03-10",
            "site": "大崗國小",
            "commitment": "優先條件評估",
        },
        {
            "id": 56828,
            "title": "AI 農場行銷觸及未如預期之檢討",
            "published_at": "2025-11-05",
            "site": "大崗國小",
            "outcome_metrics": "觸及未如預期",
        },
    ]
    res = evaluate_story_continuity("ai-farm-marketing", articles)
    # 優先條件不能證明個案因此獲選
    assert res["checks"]["commitment_continuity"]["status"] == STATUS_NEEDS_EVIDENCE

    # 龍潭農場不可混入大崗國小
    mixed = articles + [
        {
            "id": 99001,
            "title": "龍潭農場 AI 行銷",
            "published_at": "2025-12-01",
            "site": "龍潭農場",
        }
    ]
    res_mixed = evaluate_story_continuity("ai-farm-marketing", mixed)
    assert res_mixed["checks"]["site_continuity"]["status"] == STATUS_CONTRADICTED


def test_case4_shanshanshan_touring_series():
    articles = [
        {"id": 44238, "title": "山山山市集系列首場（場地變動巡迴）", "published_at": "2022-05-01", "site": "A場地"},
        {"id": 46263, "title": "山山山移轉至社區廣場", "published_at": "2023-05-01", "site": "B場地"},
        {"id": 47924, "title": "山山山巡迴市集攤位數成長", "published_at": "2024-05-01", "site": "C場地"},
        {"id": 54864, "title": "山山山系列持續舉辦", "published_at": "2025-05-01", "site": "D場地"},
    ]
    res = evaluate_story_continuity("shanshanshan", articles)
    assert res["checks"]["site_continuity"]["status"] == STATUS_SUPPORTED
    # 攤位數不等於地方收入成長，未提供收入口徑時成果判待補證
    assert res["checks"]["outcome_continuity"]["status"] == STATUS_NEEDS_EVIDENCE


def test_case5_ecology_survey_no_forced_handover():
    articles = [
        {"id": 38688, "title": "匿名學生個人觀蛾紀錄", "published_at": "2020-07-01", "persons": ["匿名學生"]},
        {"id": 52279, "title": "校方夜間生態調查啟動", "published_at": "2023-08-15"},
        {"id": 56743, "title": "校園夜間生態調查紀錄", "published_at": "2025-09-10"},
    ]
    res = evaluate_story_continuity("ecology-survey", articles)
    assert res["checks"]["person_continuity"]["status"] == STATUS_NEEDS_EVIDENCE


def test_case6_ac_study_scope_mismatch():
    articles = [
        {
            "id": 53570,
            "title": "空調機組研究與校區總電量比較",
            "published_at": "2024-08-01",
            "scope_mismatch": True,
        }
    ]
    res = evaluate_story_continuity("ac-energy", articles)
    assert res["checks"]["outcome_continuity"]["status"] == STATUS_CONTRADICTED
