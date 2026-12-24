"""五項延續性與證據判斷引擎（Governance-as-Config）。

判斷結果分為：「有佐證」、「待補證」、「有矛盾」、「不適用」。
每項皆輸出判斷理由、關聯原文（ID、標題、日期、URL、支持哪個事實）及待追問問題。
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

STATUS_SUPPORTED = "有佐證"
STATUS_NEEDS_EVIDENCE = "待補證"
STATUS_CONTRADICTED = "有矛盾"
STATUS_NOT_APPLICABLE = "不適用"

BASE_DIR = Path(__file__).resolve().parent


def load_json_config(filename: str) -> Dict[str, Any]:
    path = BASE_DIR / filename
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def _has_realized_clause(text: str, pattern: str) -> bool:
    """按分句檢查是否命中已實現動詞/成果，排除未來式、目標及否定語境。"""
    future_or_target = re.compile(r"(預計|預定|擬於|將於|規劃|明年|未來|目標|期盼|盼能|爭取)")
    negation = re.compile(r"(未達|尚未|未能|未如預期|不達|無法|取消|暫緩)")
    pat = re.compile(pattern)
    for clause in re.split(r"[，。；！？\n]+", text or ""):
        c = clause.strip()
        if not c:
            continue
        if pat.search(c) and not future_or_target.search(c) and not negation.search(c):
            return True
    return False


def _article_text(art: Dict[str, Any]) -> str:
    return " ".join(
        str(x or "")
        for x in (
            art.get("title"),
            art.get("ai_summary"),
            art.get("plain_text"),
            art.get("excerpt"),
            art.get("campus"),
            art.get("department"),
            art.get("site"),
        )
    )


def _article_year(art: Dict[str, Any]) -> Optional[int]:
    y = art.get("publish_year")
    if isinstance(y, int) and y > 0:
        return y
    pub = str(art.get("published_at") or "")
    if len(pub) >= 4 and pub[:4].isdigit():
        return int(pub[:4])
    return None


def _is_repost_or_preview(art: Dict[str, Any], repost_markers: List[str]) -> bool:
    title = str(art.get("title") or "")
    if art.get("is_repost") or art.get("is_preview_or_recap"):
        return True
    return any(m in title for m in repost_markers)


def _make_ref(art: Dict[str, Any], supported_fact: str) -> Dict[str, Any]:
    aid = art.get("id")
    url = art.get("wp_url") or art.get("url") or f"https://www.week.mcu.edu.tw/{aid}/"
    return {
        "id": aid,
        "title": art.get("title", ""),
        "date": str(art.get("published_at") or "")[:10],
        "url": url,
        "supported_fact": supported_fact,
    }


def compute_dedup_metrics(
    articles: List[Dict[str, Any]], rules: Optional[Dict[str, Any]] = None
) -> Dict[str, int]:
    """分開計算文章數、事件數與實際年份數，去重轉載與預告/回顧。"""
    rules = rules or load_json_config("continuity_rules.json")
    repost_markers = rules.get("dedup_rules", {}).get("repost_markers", [])
    seen_events = set()
    years = set()
    for art in articles:
        y = _article_year(art)
        if y:
            years.add(y)
        if _is_repost_or_preview(art, repost_markers):
            continue
        event_key = art.get("event_id") or f"{y}:{str(art.get('title') or '').strip()[:18]}"
        seen_events.add(event_key)
    return {
        "article_count": len(articles),
        "event_count": len(seen_events),
        "distinct_years": len(years),
    }


def check_site_conflict(
    articles: List[Dict[str, Any]], rules: Optional[Dict[str, Any]] = None
) -> Optional[str]:
    """檢查是否將設定檔中明確區分的不同場地混為同一設施。"""
    rules = rules or load_json_config("continuity_rules.json")
    for group in rules.get("site_disambiguation", []):
        distinct_sites = group.get("distinct_sites", [])
        found_sites = set()
        for art in articles:
            txt = _article_text(art)
            for site in distinct_sites:
                if site in txt:
                    found_sites.add(site)
        if len(found_sites) > 1:
            return f"偵測到不同場地混入同一群組（{'、'.join(sorted(found_sites))}），依規則不得合併為同一設施。"
    return None


def evaluate_story_continuity(
    story_id: str,
    articles: List[Dict[str, Any]],
    external_evidence_cfg: Optional[Dict[str, Any]] = None,
    rules_cfg: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """對單一候選故事執行五項延續性與證據判斷。"""
    rules = rules_cfg if rules_cfg is not None else load_json_config("continuity_rules.json")
    ext_cfg = (
        external_evidence_cfg
        if external_evidence_cfg is not None
        else load_json_config("external_evidence.json")
    )

    metrics = compute_dedup_metrics(articles, rules)
    site_conflict = check_site_conflict(articles, rules)
    article_ids = {art.get("id") for art in articles if art.get("id") is not None}

    # 1. 人物延續
    named_entities = set()
    handover_hits = []
    anonymous_only = True
    for art in articles:
        txt = _article_text(art)
        persons = art.get("persons") or []
        for p in persons:
            if p and "匿名" not in p and "學生" not in p:
                named_entities.add(p)
                anonymous_only = False
        if any(k in txt for k in ("交棒", "接棒", "傳承", "交接")):
            handover_hits.append(art)
        if art.get("department") or art.get("organizer"):
            anonymous_only = False

    if len(named_entities) >= 1 and (len(articles) >= 2 and not anonymous_only):
        # 若有明文交接或同具名人物跨篇出現
        person_status = STATUS_SUPPORTED
        person_reason = f"具備具名主體或明確交接脈絡（{', '.join(sorted(named_entities)[:3])}）。"
        person_refs = [_make_ref(a, "具名人物／團隊延續") for a in (handover_hits or articles[:2])]
        person_questions: List[str] = []
    else:
        person_status = STATUS_NEEDS_EVIDENCE
        person_reason = "缺乏跨篇具名人物、團隊或明文交接依據（匿名學生或個人活動不可跨篇猜測或強接）。"
        person_refs = [_make_ref(a, "待核實主體關聯") for a in articles[:2]]
        person_questions = ["請確認各年度參與團隊或負責人之間是否有正式交接或承續關係？"]

    # 2. 場域延續
    if site_conflict:
        site_status = STATUS_CONTRADICTED
        site_reason = site_conflict
        site_refs = [_make_ref(a, "場地歸屬衝突") for a in articles[:3]]
        site_questions = ["請拆分不同場地之報導，確認各自對應的實際設施與合作對象。"]
    else:
        sites = {art.get("site") for art in articles if art.get("site")}
        touring = any(
            k in _article_text(a) for a in articles for k in ("移轉", "巡迴", "場地變動", "系列")
        )
        if len(sites) == 1 or touring:
            site_status = STATUS_SUPPORTED
            site_reason = (
                f"場域一致（{next(iter(sites))}）"
                if len(sites) == 1
                else "雖有場地變動，但具明確系列活動或巡迴脈絡。"
            )
            site_refs = [_make_ref(a, "場域／系列路徑佐證") for a in articles[:2]]
            site_questions = []
        else:
            site_status = STATUS_NEEDS_EVIDENCE
            site_reason = "報導未明確標註單一具體場地或移轉路徑，僅有 AI 摘要或校區層級線索。"
            site_refs = [_make_ref(a, "場域線索待補") for a in articles[:2]]
            site_questions = ["請補充實際執行之具體場館、社區或合作學校名稱。"]

    # 3. 承諾延續
    commitment_articles = [
        a
        for a in articles
        if a.get("commitment")
        or any(k in _article_text(a) for k in ("承諾", "目標", "預計", "規劃", "交棒", "優先條件"))
    ]
    action_articles = [
        a
        for a in articles
        if a.get("commitment_stage") in ("已執行", "已達標")
        or _has_realized_clause(_article_text(a), r"(已完成|完成|導入|實施|自主營運|舉辦|驗收)")
    ]
    if commitment_articles and action_articles:
        commitment_status = STATUS_SUPPORTED
        commitment_reason = "已抽出前期承諾／規劃與後續實際行動，區分願景與已執行階段。"
        commitment_refs = [
            _make_ref(commitment_articles[0], "前期承諾／規劃"),
            _make_ref(action_articles[0], "後續執行行動"),
        ]
        commitment_questions = ["請確認原定目標期限與實際達成比例是否已有結案紀錄。"]
    elif commitment_articles:
        commitment_status = STATUS_NEEDS_EVIDENCE
        commitment_reason = "僅見願景、優先條件或規劃陳述，尚缺後續執行與達標佐證（優先條件不代表個案必然因此獲選）。"
        commitment_refs = [_make_ref(commitment_articles[0], "願景／規劃線索")]
        commitment_questions = ["該項規劃或優先條件後續是否已有具體執行成果與結案紀錄？"]
    else:
        commitment_status = STATUS_NEEDS_EVIDENCE
        commitment_reason = "現有報導未載明具體承諾提出者、目標或期限，列為待補證。"
        commitment_refs = [_make_ref(a, "待補充承諾基準") for a in articles[:1]]
        commitment_questions = ["此計畫啟動時是否有明確的年度目標、期限或主責承諾？"]

    # 4. 成果延續
    outcome_articles = [a for a in articles if a.get("outcome_metrics") or a.get("outcome_type")]
    has_scope_mismatch = any(a.get("scope_mismatch") for a in articles)
    if has_scope_mismatch:
        outcome_status = STATUS_CONTRADICTED
        outcome_reason = "偵測到不同口徑之數據混比（例如單一機組研究與校區總電量），不可直接推算成效或判定失效。"
        outcome_refs = [_make_ref(a, "口徑差異警示") for a in articles if a.get("scope_mismatch")]
        outcome_questions = ["請提供同口徑、同期間與同範圍的基準數據後再行評估。"]
    elif outcome_articles:
        outcome_status = STATUS_SUPPORTED
        outcome_reason = "已區分活動人次、實際改變與後續自主運作，並保留期間、單位與未達成結果。"
        outcome_refs = [_make_ref(a, "具口徑標註之成果紀錄") for a in outcome_articles[:2]]
        outcome_questions = []
    else:
        outcome_status = STATUS_NEEDS_EVIDENCE
        outcome_reason = "僅有一般報導摘要或舊資料缺欄位，尚無可核對口徑之量化成效（缺欄位不等於零成效）。"
        outcome_refs = [_make_ref(a, "成果欄位待補") for a in articles[:2]]
        outcome_questions = ["請補充具體期間、統計範圍、單位及實際改變（含未達預期項目）。"]

    # 5. 外部佐證
    matched_ext = []
    for rec in ext_cfg.get("records", []):
        rec_aids = set(rec.get("article_ids") or [])
        if rec.get("story_id") == story_id or (rec_aids & article_ids):
            matched_ext.append(rec)

    non_repost_ext = [r for r in matched_ext if r.get("source_relation") != "repost"]
    if non_repost_ext:
        ext_status = STATUS_SUPPORTED
        relations = {r.get("source_relation") for r in non_repost_ext}
        rel_label = "獨立第三方" if "independent_third_party" in relations else "合作夥伴佐證（非獨立第三方）"
        ext_reason = f"已關聯 {len(non_repost_ext)} 筆外部證據（{rel_label}）。"
        ext_refs = [
            {
                "id": r.get("id"),
                "title": f"{r.get('publisher')}（{rel_label}）",
                "date": r.get("published_at", ""),
                "url": r.get("url", ""),
                "supported_fact": r.get("supported_fact", ""),
            }
            for r in non_repost_ext
        ]
        ext_questions = (
            []
            if "independent_third_party" in relations
            else ["目前已具合作方佐證，如欲強化可信度，建議補充獨立第三方或校外評鑑紀錄。"]
        )
    else:
        ext_status = STATUS_NEEDS_EVIDENCE
        ext_reason = "目前尚無外部證據紀錄（重複轉載不計入獨立佐證），列為待補證。"
        ext_refs = []
        ext_questions = ["是否有合作單位官網、政府公開資料或第三方報導可資佐證？"]

    checks = {
        "person_continuity": {
            "label": "人物延續",
            "status": person_status,
            "reason": person_reason,
            "evidence_refs": person_refs,
            "follow_up_questions": person_questions,
        },
        "site_continuity": {
            "label": "場域延續",
            "status": site_status,
            "reason": site_reason,
            "evidence_refs": site_refs,
            "follow_up_questions": site_questions,
        },
        "commitment_continuity": {
            "label": "承諾延續",
            "status": commitment_status,
            "reason": commitment_reason,
            "evidence_refs": commitment_refs,
            "follow_up_questions": commitment_questions,
        },
        "outcome_continuity": {
            "label": "成果延續",
            "status": outcome_status,
            "reason": outcome_reason,
            "evidence_refs": outcome_refs,
            "follow_up_questions": outcome_questions,
        },
        "external_evidence": {
            "label": "外部佐證",
            "status": ext_status,
            "reason": ext_reason,
            "evidence_refs": ext_refs,
            "follow_up_questions": ext_questions,
        },
    }

    has_contradiction = any(c["status"] == STATUS_CONTRADICTED for c in checks.values())
    has_entity_or_site = (
        person_status == STATUS_SUPPORTED or site_status == STATUS_SUPPORTED
    )
    has_outcome = outcome_status == STATUS_SUPPORTED
    meets_threshold = metrics["distinct_years"] >= 3 and metrics["article_count"] >= 3

    if meets_threshold and has_entity_or_site and has_outcome and not has_contradiction:
        triage = "直通車・待編審"
    elif has_entity_or_site or has_contradiction or metrics["article_count"] >= 2:
        triage = "故事孵化室"
    else:
        triage = "語料典藏館"

    return {
        "story_id": story_id,
        "metrics": metrics,
        "checks": checks,
        "triage": triage,
        "manual_verified": False,
    }
