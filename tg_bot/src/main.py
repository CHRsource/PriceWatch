"""Entry point for Telegram bot worker."""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware, Bot, Dispatcher, Router
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.filters import Command, CommandObject, CommandStart
from aiogram.types import Message, TelegramObject

from .config import Settings, load_settings
from .api_client import APIClient

router = Router()


class DataMiddleware(BaseMiddleware):
    """Middleware to inject settings and api_client into handlers."""

    def __init__(self, settings: Settings, api_client: APIClient | None):
        self.settings = settings
        self.api_client = api_client
        super().__init__()

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        data["settings"] = self.settings
        data["api_client"] = self.api_client
        return await handler(event, data)


async def _link_account(message: Message, code: str, api_client: APIClient | None) -> None:
    code = code.strip()
    if not code:
        await message.answer(
            "Код не указан. Получите новый код в личном кабинете PriceWatch."
        )
        return

    if api_client is None:
        await message.answer(
            "API не настроен. Обратитесь к администратору (API_BASE_URL отсутствует)."
        )
        return

    try:
        response = await api_client.link_telegram(
            code=code,
            chat_id=message.chat.id,
            username=message.from_user.username if message.from_user else None,
        )
    except Exception as exc:  # noqa: BLE001
        logging.exception("Failed to link telegram", exc_info=exc)
        await message.answer(
            "Не удалось привязать Telegram. Убедитесь, что ссылка актуальна и код не истёк."
        )
        return

    status = response.get("status", "success")
    message_text = (
        response.get("message")
        or response.get("detail")
        or ("✅ Telegram успешно привязан!" if status == "success" else str(response))
    )

    await message.answer(message_text)


@router.message(CommandStart())
async def cmd_start(message: Message, command: CommandObject, api_client: APIClient | None = None) -> None:
    if command.args:
        await _link_account(message, command.args, api_client)
        return

    await message.answer(
        "Привет! Я бот PriceWatch.\n"
        "Чтобы подключить Telegram-уведомления, перейди по кнопке \"Подключить Telegram\" "
        "в личном кабинете или отправь код вручную командой /link &lt;код&gt;."
    )


@router.message(Command("help"))
async def cmd_help(message: Message) -> None:
    await message.answer(
        "Доступные команды:\n"
        "/start — приветствие\n"
        "/link &lt;код&gt; — привязать Telegram к аккаунту PriceWatch\n"
        "/stop — отключить уведомления и отвязать аккаунт"
    )


@router.message(Command("link"))
async def cmd_link(
    message: Message, 
    command: CommandObject, 
    settings: Settings | None = None,
    api_client: APIClient | None = None
) -> None:
    if not settings:
        logging.error("Bot settings missing in context")
        await message.answer("Внутренняя ошибка. Попробуйте позже.")
        return

    if not command.args:
        await message.answer(
            "Пожалуйста, укажите код: /link &lt;код&gt;.\n"
            "Код можно получить в настройках уведомлений PriceWatch."
        )
        return

    await _link_account(message, command.args, api_client)


@router.message(Command("stop"))
async def cmd_stop(message: Message, api_client: APIClient | None = None) -> None:
    if api_client is None:
        await message.answer(
            "API не настроен. Обратитесь к администратору (API_BASE_URL отсутствует)."
        )
        return

    try:
        response = await api_client.unlink_telegram(chat_id=message.chat.id)
    except Exception as exc:  # noqa: BLE001
        logging.exception("Failed to unlink telegram", exc_info=exc)
        await message.answer(
            "Не удалось отключить уведомления. Попробуйте позже или обратитесь в поддержку."
        )
        return

    message_text = (
        response.get("message")
        or response.get("detail")
        or "❌ Telegram-уведомления отключены."
    )

    await message.answer(message_text)


def setup_dispatcher(settings: Settings, api_client: APIClient | None) -> Dispatcher:
    dp = Dispatcher()
    
    # Register middleware to inject settings and api_client
    router.message.middleware(DataMiddleware(settings, api_client))
    dp.include_router(router)

    async def on_startup() -> None:
        logging.info("Telegram bot started")

    async def on_shutdown() -> None:
        if api_client:  # pragma: no branch
            await api_client.close()
        logging.info("Telegram bot stopped")

    dp.startup.register(on_startup)
    dp.shutdown.register(on_shutdown)

    return dp


async def main() -> None:
    settings = load_settings()
    settings.configure_logging()

    bot = Bot(
        settings.telegram_bot_token,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML)
    )
    api_client = None
    if settings.api_base_url:
        api_client = APIClient(settings.api_base_url, settings.api_token)

    dp = setup_dispatcher(settings, api_client)

    try:
        await dp.start_polling(bot)
    finally:
        if api_client is not None:
            await api_client.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logging.info("Bot stopped")
