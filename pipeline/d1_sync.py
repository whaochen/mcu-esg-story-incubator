"""透過 Cloudflare D1 HTTP API 執行 SQL 寫入與水位線同步。"""

from __future__ import annotations

from typing import Any
import httpx


class D1Client:
    def __init__(self, account_id: str, database_id: str, api_token: str) -> None:
        self.url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/d1/database/{database_id}/query"
        self.headers = {
            "Authorization": f"Bearer {api_token}",
            "Content-Type": "application/json",
        }

    def execute(self, sql: str, params: list[Any] | None = None) -> list[dict[str, Any]]:
        payload: dict[str, Any] = {"sql": sql}
        if params:
            payload["params"] = params

        with httpx.Client(timeout=30.0) as client:
            resp = client.post(self.url, headers=self.headers, json=payload)
            resp.raise_for_status()
            data = resp.json()

        if not data.get("success"):
            raise RuntimeError(f"D1 query failed: {data.get('errors')}")
        results = data.get("result", [])
        return results[0].get("results", []) if results else []

    def get_sync_state(self, key: str) -> str | None:
        rows = self.execute("SELECT value FROM sync_state WHERE key = ?", [key])
        return rows[0]["value"] if rows else None

    def set_sync_state(self, key: str, value: str) -> None:
        self.execute(
            """
            INSERT INTO sync_state (key, value, updated_at)
            VALUES (?, ?, datetime('now'))
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
            """,
            [key, value],
        )
