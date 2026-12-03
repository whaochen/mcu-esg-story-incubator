"""第二道：Gemini Flash Structured Outputs 雙軌貼標（NER + GRI/STARS + 單篇成熟度）。"""

from __future__ import annotations

import json
import time
from typing import Callable, TypeVar
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

T = TypeVar("T")


class ExtractedEntities(BaseModel):
    people: list[str] = Field(default_factory=list, description="報導中提及之關鍵人物或師長")
    departments: list[str] = Field(default_factory=list, description="相關系所、行政單位或社團")
    programs: list[str] = Field(default_factory=list, description="永續計畫、課程或活動名稱")


class ArticleAnalysis(BaseModel):
    is_esg_relevant: bool = Field(description="是否具備環境、社會、治理或大學永續內化價值")
    campus: str = Field(default="", description="主要校區或系所（如：桃園校區、台北校區、金門分部、美國分校）")
    entities: ExtractedEntities = Field(default_factory=ExtractedEntities)
    gri_tags: list[str] = Field(default_factory=list, description="對齊之 GRI 準則標籤，如 GRI 302 能源")
    stars_tags: list[str] = Field(default_factory=list, description="對齊之 AASHE STARS 標籤，如 AC 課程、OP 營運、EN 參與")
    ai_summary: str = Field(default="", description="100 字以內之客觀繁體中文摘要")
    maturity_score: int = Field(ge=1, le=5, description="單篇永續內化潛力初評 (1-5)")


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
    def __init__(self, api_key: str, model: str = "gemini-3.5-flash-lite") -> None:
        self.client = genai.Client(api_key=api_key)
        self.model = model

    @staticmethod
    def _call_with_retry(fn: Callable[[], T], max_retries: int = 5, base_delay: float = 2.0) -> T:
        """遇到 503 UNAVAILABLE 或 429 時以指數退避重試，最多 max_retries 次。"""
        for attempt in range(max_retries):
            try:
                return fn()
            except Exception as exc:
                msg = str(exc)
                is_retryable = ("503" in msg) or ("UNAVAILABLE" in msg) or ("429" in msg)
                if not is_retryable or attempt == max_retries - 1:
                    raise
                delay = base_delay * (2**attempt)
                print(f"[Gemini Retry] 遇到暫時性錯誤 ({msg[:80]}...)，{delay:.1f}s 後進行第 {attempt + 1}/{max_retries} 次重試...")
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

    def embed_texts(self, texts: list[str], model: str = "gemini-embedding-001") -> list[list[float]]:
        if not texts:
            return []
        result = self._call_with_retry(
            lambda: self.client.models.embed_content(
                model=model,
                contents=texts,
            )
        )
        return [e.values for e in result.embeddings]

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
