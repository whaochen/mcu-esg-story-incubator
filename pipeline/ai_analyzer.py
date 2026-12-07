"""第二道：Gemini Flash Structured Outputs 雙軌貼標（NER + GRI/STARS + 單篇成熟度）。"""

from __future__ import annotations

import json
import time
from enum import Enum
from typing import Callable, TypeVar
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

T = TypeVar("T")


class QuotaExhaustedError(RuntimeError):
    """Gemini API 每日配額耗盡（429 RESOURCE_EXHAUSTED）時拋出，供主流程優雅停止。"""


class GriTag(str, Enum):
    GRI_102 = "GRI 102 治理"
    GRI_203 = "GRI 203 間接經濟衝擊"
    GRI_302 = "GRI 302 能源"
    GRI_304 = "GRI 304 生物多樣性"
    GRI_305 = "GRI 305 排放"
    GRI_306 = "GRI 306 廢棄物"
    GRI_403 = "GRI 403 職業安全衛生"
    GRI_404 = "GRI 404 訓練與教育"
    GRI_413 = "GRI 413 當地社區"


class StarsTag(str, Enum):
    AC = "AC 課程"
    OP = "OP 營運"
    EN = "EN 社會參與"
    PA = "PA 規劃與行政"
    IN = "IN 創新"


class SustainabilityLens(str, Enum):
    LOCAL = "地方創生"
    NETZERO = "淨零校園"
    GLOBAL = "跨國共融"
    TEN_POWERS = "十力教育"
    GOVERNANCE = "全校治理"


class ExtractedEntities(BaseModel):
    people: list[str] = Field(default_factory=list, description="報導中提及之關鍵人物或師長")
    departments: list[str] = Field(default_factory=list, description="相關系所、行政單位或社團")
    programs: list[str] = Field(default_factory=list, description="永續計畫、課程或活動名稱")


class ArticleAnalysis(BaseModel):
    is_esg_relevant: bool = Field(description="是否具備環境、社會、治理或大學永續內化價值")
    campus: str = Field(default="", description="主要校區或系所（如：桃園校區、台北校區、金門分部、美國分校）")
    lens: SustainabilityLens = Field(default=SustainabilityLens.GOVERNANCE, description="對應之五大永續透鏡")
    entities: ExtractedEntities = Field(default_factory=ExtractedEntities)
    gri_tags: list[GriTag] = Field(default_factory=list, description="嚴格對齊之 GRI 準則標籤")
    stars_tags: list[StarsTag] = Field(default_factory=list, description="嚴格對齊之 AASHE STARS 標籤")
    ai_summary: str = Field(default="", description="100 字以內之客觀繁體中文摘要")
    maturity_score: int = Field(ge=1, le=5, description="單篇永續內化潛力初評 (1-5)")


class BatchArticleResult(BaseModel):
    id: int = Field(description="對應輸入文章的 id")
    is_esg_relevant: bool = Field(description="是否具備環境、社會、治理或大學永續內化價值")
    campus: str = Field(default="", description="主要校區或系所")
    lens: SustainabilityLens = Field(default=SustainabilityLens.GOVERNANCE)
    gri_tags: list[GriTag] = Field(default_factory=list)
    stars_tags: list[StarsTag] = Field(default_factory=list)
    ai_summary: str = Field(default="", description="100 字以內繁體中文摘要")
    maturity_score: int = Field(ge=1, le=5)


class BatchAnalysisResponse(BaseModel):
    results: list[BatchArticleResult] = Field(default_factory=list)


class StoryGapAnalysis(BaseModel):
    suggested_title: str = Field(description="具備永續故事張力之暫定故事線名稱")
    campus_dept: str = Field(description="主要校區／系所")
    missing_evidence: list[str] = Field(default_factory=list, description="目前語料缺少的量化數據或 MRV 證據")
    interview_questions: list[str] = Field(default_factory=list, description="建議後續約訪人物或主辦單位的補訪問題清單")


SYSTEM_PROMPT = """你是銘傳大學永續發展辦公室的資深編輯與 ESG 分析師。
請閱讀《銘傳一週》的單篇文章，嚴格依據內容進行客觀分析（禁止腦補未提及之數據）：
1. 判斷是否具備 ESG / 大學永續內化價值（is_esg_relevant）。
2. 擷取校區/系所、人物、單位、計畫名稱（NER）。
3. 對齊 GRI 準則與 AASHE STARS 分類標籤。
4. 撰寫 100 字內繁體中文摘要，並給予 1-5 分的單篇內化潛力初評。"""


class GeminiAnalyzer:
    def __init__(self, api_key: str, model: str = "gemini-3.5-flash-lite", rate_limit_sec: float = 4.5) -> None:
        self.client = genai.Client(api_key=api_key)
        self.model = model
        self.rate_limit_sec = rate_limit_sec
        self._last_call_ts = 0.0

    def _wait_rate_limit(self) -> None:
        """每次呼叫 Gemini API 前強制間隔 rate_limit_sec 秒（預設 4.5 秒）。"""
        elapsed = time.monotonic() - self._last_call_ts
        if self._last_call_ts > 0 and elapsed < self.rate_limit_sec:
            time.sleep(self.rate_limit_sec - elapsed)
        self._last_call_ts = time.monotonic()

    def _call_with_retry(self, fn: Callable[[], T], max_retries: int = 5, base_delay: float = 5.0) -> T:
        """遇到 429 最多重試 2 次（每次 15s）；遇到 503 UNAVAILABLE 最多重試 5 次（5s, 10s, 20s, 30s），仍失敗則拋出 QuotaExhaustedError 優雅停止。"""
        for attempt in range(max_retries):
            self._wait_rate_limit()
            try:
                return fn()
            except Exception as exc:
                msg = str(exc)
                is_429 = "429" in msg or "RESOURCE_EXHAUSTED" in msg
                is_daily_quota = "PerDay" in msg or "RPD" in msg or "Quota exceeded" in msg
                if is_429 and (is_daily_quota or attempt >= 1):
                    raise QuotaExhaustedError(f"Gemini API quota exhausted: {msg[:120]}") from exc

                is_503 = "503" in msg or "UNAVAILABLE" in msg
                if is_503 and attempt == max_retries - 1:
                    raise QuotaExhaustedError(f"Gemini API 503 high demand after {max_retries} retries: {msg[:100]}") from exc
                if not (is_429 or is_503):
                    raise
                delay = 15.0 if is_429 else min(30.0, base_delay * (2**attempt))
                print(f"[Gemini Retry] 遇到 {'429 限流' if is_429 else '503 暫時不可用'}，{delay:.1f}s 後進行第 {attempt + 1}/{max_retries} 次重試...")
                time.sleep(delay)
        raise RuntimeError("Unreachable retry state")

    def analyze_article(self, title: str, plain_text: str) -> tuple[ArticleAnalysis, dict[str, int]]:
        prompt = f"標題：{title}\n\n內文：\n{plain_text[:4000]}"
        response = self._call_with_retry(
            lambda: self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=ArticleAnalysis,
                    temperature=0.1,
                ),
            )
        )
        usage = getattr(response, "usage_metadata", None)
        tokens = {
            "prompt_tokens": getattr(usage, "prompt_token_count", 0) or 0,
            "candidates_tokens": getattr(usage, "candidates_token_count", 0) or 0,
            "total_tokens": getattr(usage, "total_token_count", 0) or 0,
        }
        return ArticleAnalysis.model_validate_json(response.text), tokens

    def analyze_batch(self, items: list[dict[str, str | int]]) -> tuple[list[BatchArticleResult], dict[str, int]]:
        """加速器 2：單次請求同時打包多篇報導進行雙軌貼標。"""
        formatted = json.dumps(items, ensure_ascii=False)
        prompt = f"請針對以下多篇《銘傳一週》報導逐一分析，並依原 id 回傳 results 陣列：\n{formatted}"
        response = self._call_with_retry(
            lambda: self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=BatchAnalysisResponse,
                    temperature=0.1,
                ),
            )
        )
        usage = getattr(response, "usage_metadata", None)
        tokens = {
            "prompt_tokens": getattr(usage, "prompt_token_count", 0) or 0,
            "candidates_tokens": getattr(usage, "candidates_token_count", 0) or 0,
            "total_tokens": getattr(usage, "total_token_count", 0) or 0,
        }
        parsed = BatchAnalysisResponse.model_validate_json(response.text)
        return parsed.results, tokens

    def embed_texts(self, texts: list[str], model: str = "gemini-embedding-001") -> list[list[float]]:
        if not texts:
            return []
        all_embeddings: list[list[float]] = []
        # Gemini BatchEmbedContentsRequest 單次上限為 100 筆
        for i in range(0, len(texts), 100):
            chunk = texts[i : i + 100]
            result = self._call_with_retry(
                lambda c=chunk: self.client.models.embed_content(
                    model=model,
                    contents=c,
                )
            )
            all_embeddings.extend(e.values for e in result.embeddings)
        return all_embeddings

    def generate_story_gap_analysis(self, articles_brief: list[dict[str, str]]) -> StoryGapAnalysis:
        formatted = json.dumps(articles_brief, ensure_ascii=False, indent=2)
        prompt = f"以下是同一跨年度永續故事線的歷年報導摘要，請生成暫定故事名稱、主要校區系所、MRV 證據缺口與補訪問題清單：\n{formatted}"
        response = self._call_with_retry(
            lambda: self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=StoryGapAnalysis,
                    temperature=0.2,
                ),
            )
        )
        return StoryGapAnalysis.model_validate_json(response.text)
