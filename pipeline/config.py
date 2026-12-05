"""管線設定與第一道零 Token 過濾規則（依據 SA_SPEC.md）。"""

import os
from dataclasses import dataclass

WP_API_BASE = "https://www.week.mcu.edu.tw/wp-json/wp/v2/posts"

# 第一道：MVP 白名單分類 ID（直接擷取）
WHITELIST_CATEGORY_IDS: tuple[int, ...] = (
    17,  # 銘傳焦點
    5,   # 金門分部
    24,  # 生活專欄
    6,   # 辦學成果
    8,   # 美國分校
    15,  # 校務發展
    14,  # 十力教育
    2,   # 校友動態
)

# 黑名單分類 ID（嚴格排除）
BLACKLIST_CATEGORY_IDS: set[int] = {
    21,    # 活動連線
    22,    # 運動天地
    4,     # 文藝獎公告
    16,    # 站務公告
    1430,  # 70sport
}

# 標題關鍵字黑名單（額外剔除雜訊）
BLACKLIST_TITLE_KEYWORDS: tuple[str, ...] = (
    "活動辦法",
    "抽好禮",
    "抽平板",
    "問卷",
    "招生中",
    "招生簡章",
    "說明會",
    "成發",
    "新生盃",
    "停水",
    "停電",
    "考試日程",
    "期中考",
    "期末考",
    "人事異動",
    "失物招領",
    "社團招新",
    "行事曆",
    "放假公告",
    "選課須知",
)


@dataclass(frozen=True)
class PipelineConfig:
    gemini_api_key: str
    cf_account_id: str
    cf_api_token: str
    d1_database_id: str
    r2_bucket_name: str
    r2_endpoint_url: str
    r2_access_key_id: str
    r2_secret_access_key: str

    @classmethod
    def from_env(cls) -> "PipelineConfig":
        account_id = os.environ.get("CF_ACCOUNT_ID", "")
        return cls(
            gemini_api_key=os.environ.get("GEMINI_API_KEY", ""),
            cf_account_id=account_id,
            cf_api_token=os.environ.get("CF_API_TOKEN", ""),
            d1_database_id=os.environ.get("D1_DATABASE_ID", ""),
            r2_bucket_name=os.environ.get("R2_BUCKET_NAME", "mcu-esg-media"),
            r2_endpoint_url=os.environ.get(
                "R2_ENDPOINT_URL",
                f"https://{account_id}.r2.cloudflarestorage.com" if account_id else "",
            ),
            r2_access_key_id=os.environ.get("R2_ACCESS_KEY_ID", ""),
            r2_secret_access_key=os.environ.get("R2_SECRET_ACCESS_KEY", ""),
        )
