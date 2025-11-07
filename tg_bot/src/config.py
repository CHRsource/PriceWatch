"""Configuration loader for Telegram bot."""
from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import Optional

from dotenv import load_dotenv


@dataclass(slots=True)
class Settings:
    telegram_bot_token: str
    api_base_url: Optional[str]
    api_token: Optional[str]
    log_level: str = "INFO"

    def configure_logging(self) -> None:
        logging.basicConfig(
            level=getattr(logging, self.log_level.upper(), logging.INFO),
            format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        )


def load_settings() -> Settings:
    load_dotenv()

    bot_token = os.getenv("TELEGRAM_BOT_TOKEN")
    if not bot_token:
        raise RuntimeError("TELEGRAM_BOT_TOKEN is not set")

    api_base_url = os.getenv("API_BASE_URL")
    if api_base_url:
        api_base_url = api_base_url.rstrip("/")

    return Settings(
        telegram_bot_token=bot_token,
        api_base_url=api_base_url,
        api_token=os.getenv("API_BOT_TOKEN"),
        log_level=os.getenv("LOG_LEVEL", "INFO"),
    )
