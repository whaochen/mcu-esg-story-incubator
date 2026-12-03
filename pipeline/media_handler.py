"""Cloudflare R2 媒體處理：精選故事 600px WebP 縮圖 (<50KB) 與純文字快照備份。"""

from __future__ import annotations

import io
import boto3
import httpx
from PIL import Image


class R2MediaHandler:
    def __init__(
        self,
        bucket_name: str,
        endpoint_url: str,
        access_key_id: str,
        secret_access_key: str,
    ) -> None:
        self.bucket_name = bucket_name
        self.s3 = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key_id,
            aws_secret_access_key=secret_access_key,
            region_name="auto",
        )

    def upload_text_snapshot(self, article_id: int, plain_text: str) -> str:
        """上傳純文字冷備份快照至 R2，回傳 R2 Key。"""
        key = f"snapshots/{article_id}.txt"
        self.s3.put_object(
            Bucket=self.bucket_name,
            Key=key,
            Body=plain_text.encode("utf-8"),
            ContentType="text/plain; charset=utf-8",
        )
        return key

    def upload_webp_thumbnail(self, article_id: int, image_url: str) -> str:
        """下載原圖並轉為寬度 600px、小於 50KB 之 WebP 縮圖上傳 R2。"""
        with httpx.Client(timeout=20.0, follow_redirects=True) as client:
            resp = client.get(image_url)
            resp.raise_for_status()

        img = Image.open(io.BytesIO(resp.content)).convert("RGB")
        target_width = 600
        if img.width > target_width:
            ratio = target_width / float(img.width)
            target_height = int(img.height * ratio)
            img = img.resize((target_width, target_height), Image.Resampling.LANCZOS)

        quality = 80
        buffer = io.BytesIO()
        while quality >= 30:
            buffer.seek(0)
            buffer.truncate(0)
            img.save(buffer, format="WEBP", quality=quality, method=6)
            if buffer.tell() <= 50 * 1024:
                break
            quality -= 10

        key = f"thumbs/{article_id}.webp"
        self.s3.put_object(
            Bucket=self.bucket_name,
            Key=key,
            Body=buffer.getvalue(),
            ContentType="image/webp",
        )
        return key
