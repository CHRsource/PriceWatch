from parsers.browser_session import BrowserSession
from parsers.ozon_parser import parse_ozon
from parsers.wildberries_parser import parse_wildberries

import asyncio
import json
import logging
import os
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional

import nest_asyncio
import redis.asyncio as redis
from dotenv import load_dotenv

# Apply nest_asyncio to allow nested event loops (required for CDP Mode in async context)
nest_asyncio.apply()

# Загрузка переменных окружения из .env файла
load_dotenv()

# Настройка логирования
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")

# Директория для сохранения скриншотов
SCREENSHOTS_DIR = Path(__file__).parent.parent / "screenshots"
SCREENSHOTS_DIR.mkdir(exist_ok=True)


def save_screenshot(screenshot_bytes: bytes, job_id: str, url: str) -> Optional[str]:
    """
    Сохраняет скриншот в файл.

    Args:
        screenshot_bytes: Байты скриншота
        job_id: ID задачи
        url: URL страницы

    Returns:
        Путь к сохранённому файлу или None в случае ошибки
    """
    try:
        # Создаём имя файла с timestamp и job_id
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        # Безопасное имя из URL (заменяем спецсимволы)
        safe_url = "".join(c if c.isalnum() else "_" for c in url[:50])
        filename = f"{timestamp}_{job_id}_{safe_url}.png"
        filepath = SCREENSHOTS_DIR / filename

        # Сохраняем скриншот
        filepath.write_bytes(screenshot_bytes)
        logger.info(f"Screenshot saved: {filepath}")

        return str(filepath)
    except Exception as e:
        logger.error(f"Error saving screenshot: {str(e)}", exc_info=True)
        return None


async def process_job(
    session: BrowserSession, payload: Dict[str, Any], job_id: str = "unknown"
) -> Dict[str, Any]:
    """
    Обрабатывает задачу парсинга страницы.

    Args:
        session: Активная браузерная сессия BrowserSession
        payload: Словарь с полями url, domain, localJobId и др.
        job_id: ID задачи для сохранения скриншота

    Returns:
        Словарь с результатами: duration_ms, price, price_value, product_name, in_stock, screenshot_size, error
    """
    url = payload.get("url")
    domain = payload.get("domain", "")

    if not url:
        raise ValueError("URL is required in payload")

    start_time = time.time()
    result = {
        "duration_ms": 0,
        "price": None,
        "price_value": None,
        "product_name": None,
        "in_stock": None,
        "screenshot_size": 0,
        "error": None,
        "parsed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    try:
        logger.info(f"Processing job {job_id}: {url}")

        # Определяем тип сайта для парсера
        site_type = None
        if "ozon" in domain.lower():
            site_type = "ozon"
        elif "wildberries" in domain.lower() or domain.lower() == "wb.ru":
            site_type = "wildberries"

        if not site_type:
            raise ValueError(f"Unsupported domain: {domain}")

        # Navigate to URL (activates CDP Mode if enabled)
        logger.info(f"Navigating to: {url}")
        session.navigate_to(url)

        # Получаем драйвер SeleniumBase
        sb = session.get_driver()

        # Используем соответствующий парсер в зависимости от сайта
        loop = asyncio.get_event_loop()
        if site_type == "ozon":
            parse_result = await loop.run_in_executor(None, parse_ozon, sb, url)
        elif site_type == "wildberries":
            parse_result = await loop.run_in_executor(None, parse_wildberries, sb, url)
        else:
            raise ValueError(f"Unknown site type: {site_type}")

        # Обновляем результат данными из парсера
        result["price"] = parse_result.get("price")
        result["price_value"] = parse_result.get("price_value")
        result["product_name"] = parse_result.get("product_name")
        result["in_stock"] = parse_result.get("in_stock")

        # Обрабатываем скриншот
        screenshot = parse_result.get("screenshot")
        if screenshot:
            result["screenshot_size"] = len(screenshot)
            logger.info(f"Screenshot captured: {len(screenshot)} bytes")

            # Сохраняем скриншот в директорию screenshots
            screenshot_path = save_screenshot(screenshot, job_id, url)
            if screenshot_path:
                result["screenshot_path"] = screenshot_path

        # Проверяем наличие ошибки
        if parse_result.get("error"):
            result["error"] = parse_result["error"]

        # Логируем результаты
        if result["price"]:
            logger.info(
                f"Successfully parsed {site_type}: price={result['price']}, product={result['product_name']}"
            )
        else:
            logger.warning(f"Price not found for {url}")

    except Exception as e:
        logger.error(f"Error processing job for {url}: {str(e)}", exc_info=True)
        result["error"] = str(e)
        result["in_stock"] = False

    finally:
        # Вычисляем время выполнения
        duration_ms = int((time.time() - start_time) * 1000)
        result["duration_ms"] = duration_ms
        logger.info(f"Job processing completed in {duration_ms}ms")

        # Возвращаемся на about:blank для очистки состояния браузера
        session.reset_page()

    return result


async def run():
    r = redis.from_url(REDIS_URL)
    await r.ping()
    logger.info(f"✓ Worker successfully connected to Redis at {REDIS_URL}")

    # Создаём единую сессию браузера для всех задач
    session = BrowserSession()
    session.start()
    logger.info("✓ Browser session initialized")

    try:
        while True:
            try:
                # BRPOP ожидает элемент с таймаутом
                item = await r.blpop("job_queue", timeout=5)
            except asyncio.CancelledError:
                logger.info("Worker received shutdown signal")
                break
            if not item:
                await asyncio.sleep(0.5)
                continue

            # item = (b'job_queue', b'rjob_...')
            redisJobId = item[1].decode()
            key = f"job:{redisJobId}"

            # Получаем payload
            data = await r.hget(key, "payload")
            payload = json.loads(data) if data else {}
            logger.info(f"Processing job {redisJobId}: {payload.get('url', 'unknown')}")

            try:
                # Устанавливаем статус "running"
                await r.hset(
                    key,
                    mapping={
                        "status": "running",
                        "started_at": time.strftime(
                            "%Y-%m-%dT%H:%M:%SZ", time.gmtime()
                        ),
                    },
                )
                await r.publish(
                    "job_events",
                    json.dumps({"redisJobId": redisJobId, "status": "running"}),
                )

                # Обрабатываем задачу с использованием единой сессии
                result = await process_job(session, payload, job_id=redisJobId)

                # Определяем финальный статус
                final_status = "done" if not result.get("error") else "failed"

                # Записываем результат
                await r.hset(
                    key,
                    mapping={
                        "result": json.dumps(result),
                        "status": final_status,
                        "finished_at": time.strftime(
                            "%Y-%m-%dT%H:%M:%SZ", time.gmtime()
                        ),
                    },
                )
                await r.publish(
                    "job_events",
                    json.dumps(
                        {
                            "redisJobId": redisJobId,
                            "status": final_status,
                            "result": result,
                        }
                    ),
                )

                logger.info(f"Job {redisJobId} completed with status: {final_status}")

            except Exception as e:
                logger.error(
                    f"Critical error processing job {redisJobId}: {str(e)}",
                    exc_info=True,
                )
                await r.hset(
                    key,
                    mapping={
                        "status": "failed",
                        "error": str(e),
                        "finished_at": time.strftime(
                            "%Y-%m-%dT%H:%M:%SZ", time.gmtime()
                        ),
                    },
                )
                await r.publish(
                    "job_events",
                    json.dumps(
                        {"redisJobId": redisJobId, "status": "failed", "error": str(e)}
                    ),
                )

    except KeyboardInterrupt:
        logger.info("Worker interrupted by user (Ctrl+C)")

    finally:
        # Закрываем сессию браузера при завершении работы
        logger.info("Shutting down worker...")
        session.close(force=True)  # Force close to avoid event loop issues
        logger.info("✓ Worker shutdown complete")


if __name__ == "__main__":
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        logger.info("✓ Worker stopped")
        # Exit cleanly without traceback
        sys.exit(0)
