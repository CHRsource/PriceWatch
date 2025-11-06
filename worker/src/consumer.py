import asyncio
import json
import logging
import os
import time
from typing import Dict, Any, Optional
from pathlib import Path
from datetime import datetime

import redis.asyncio as redis
from dotenv import load_dotenv
from extractor.parser import render_page, extract_by_selector, extract_product_name

# Загрузка переменных окружения из .env файла
load_dotenv()

# Настройка логирования
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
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


async def process_job(payload: Dict[str, Any], job_id: str = "unknown") -> Dict[str, Any]:
    """
    Обрабатывает задачу парсинга страницы.
    
    Args:
        payload: Словарь с полями url, domain, localJobId и др.
        job_id: ID задачи для сохранения скриншота
        
    Returns:
        Словарь с результатами: duration_ms, price, availability, screenshot_size, error
    """
    url = payload.get('url')
    domain = payload.get('domain', '')
    
    if not url:
        raise ValueError("URL is required in payload")
    
    start_time = time.time()
    result = {
        "duration_ms": 0,
        "price": None,
        "in_stock": None,
        "screenshot_size": 0,
        "error": None,
        "parsed_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    
    try:
        logger.info(f"Rendering page: {url}")
        
        # Определяем тип сайта для парсера
        site_type = None
        if 'ozon' in domain.lower():
            site_type = 'ozon'
        elif 'wildberries' in domain.lower() or domain.lower() == 'wb.ru':
            site_type = 'wildberries'
        
        # Рендерим страницу с помощью Playwright
        html, screenshot = await render_page(url, headless=True, timeout=60000, site=site_type)
        
        if not html:
            raise Exception("Failed to render page - empty HTML")
        
        logger.info(f"Page rendered successfully, HTML size: {len(html)} bytes")
        
        # Извлекаем название товара
        product_name = extract_product_name(html, site=site_type)

        # Извлекаем цену
        # TODO: В будущем получать селекторы из API по domain
        price_text = extract_by_selector(html, selector=None, site=site_type)

        if price_text:
            result["price"] = price_text
            result["in_stock"] = True
            logger.info(f"Price extracted: {price_text}")
        else:
            result["in_stock"] = False
            logger.warning(f"Price not found for {url}")

        if product_name:
            result["product_name"] = product_name
            logger.info(f"Product name extracted: {product_name}")
        else:
            logger.warning(f"Product name not found for {url}")
        
        # Информация о скриншоте и сохранение
        if screenshot:
            result["screenshot_size"] = len(screenshot)
            logger.info(f"Screenshot captured: {len(screenshot)} bytes")
            
            # Сохраняем скриншот в директорию screenshots
            screenshot_path = save_screenshot(screenshot, job_id, url)
            if screenshot_path:
                result["screenshot_path"] = screenshot_path
        
    except Exception as e:
        logger.error(f"Error processing job for {url}: {str(e)}", exc_info=True)
        result["error"] = str(e)
        result["in_stock"] = False
    
    finally:
        # Вычисляем время выполнения
        duration_ms = int((time.time() - start_time) * 1000)
        result["duration_ms"] = duration_ms
        logger.info(f"Job processing completed in {duration_ms}ms")
    
    return result


async def run():
    r = redis.from_url(REDIS_URL)
    await r.ping()
    logger.info(f"✓ Worker successfully connected to Redis at {REDIS_URL}")
    
    while True:
        # BRPOP ожидает элемент с таймаутом
        item = await r.blpop("job_queue", timeout=5)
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
                    "started_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                },
            )
            await r.publish(
                "job_events", 
                json.dumps({"redisJobId": redisJobId, "status": "running"})
            )
            
            # Обрабатываем задачу
            result = await process_job(payload, job_id=redisJobId)
            
            # Определяем финальный статус
            final_status = "done" if not result.get("error") else "failed"
            
            # Записываем результат
            await r.hset(
                key,
                mapping={
                    "result": json.dumps(result),
                    "status": final_status,
                    "finished_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                },
            )
            await r.publish(
                "job_events", 
                json.dumps({
                    "redisJobId": redisJobId, 
                    "status": final_status,
                    "result": result
                })
            )
            
            logger.info(f"Job {redisJobId} completed with status: {final_status}")
            
        except Exception as e:
            logger.error(f"Critical error processing job {redisJobId}: {str(e)}", exc_info=True)
            await r.hset(
                key, 
                mapping={
                    "status": "failed", 
                    "error": str(e),
                    "finished_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }
            )
            await r.publish(
                "job_events", 
                json.dumps({"redisJobId": redisJobId, "status": "failed", "error": str(e)})
            )


if __name__ == "__main__":
    asyncio.run(run())
