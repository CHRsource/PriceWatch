"""Simple HTTP client for interacting with PriceWatch API."""
from __future__ import annotations

from typing import Any, Dict, Optional

import httpx


class APIClient:
    def __init__(self, base_url: Optional[str], token: Optional[str]) -> None:
        self.base_url = base_url
        self.token = token
        self._client = httpx.AsyncClient(timeout=10.0)

    async def close(self) -> None:
        await self._client.aclose()

    async def link_telegram(self, code: str, chat_id: int, username: Optional[str]) -> Dict[str, Any]:
        if not self.base_url:
            raise RuntimeError("API_BASE_URL is not configured")

        payload = {
            "token": code,
            "chatId": str(chat_id),
            "username": username,
        }
        headers: Dict[str, str] = {}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"

        response = await self._client.post(
            f"{self.base_url}/notifications/telegram/link",
            json=payload,
            headers=headers,
        )
        response.raise_for_status()
        return response.json()

    async def unlink_telegram(self, chat_id: int) -> Dict[str, Any]:
        if not self.base_url:
            raise RuntimeError("API_BASE_URL is not configured")

        payload = {
            "token": "",
            "chatId": str(chat_id),
            "unlink": True,
        }
        headers: Dict[str, str] = {}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"

        response = await self._client.post(
            f"{self.base_url}/notifications/telegram/link",
            json=payload,
            headers=headers,
        )
        response.raise_for_status()
        return response.json()
