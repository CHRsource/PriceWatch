import re
from urllib.parse import urlparse

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

# Загрузка переменных окружения из .env файла
load_dotenv()

from .llm_client import ask_llm_for_selectors
from .parser import extract_by_selector, extract_first_price, render_page
from .schemas import DryRunRequest, DryRunResponse, PriceResult

app = FastAPI(title="PriceWatch Extractor", version="0.1")

SUPPORTED_DOMAINS = ["ozon.ru", "www.ozon.ru", "wildberries.ru", "www.wildberries.ru"]


@app.post("/dry-run", response_model=DryRunResponse)
async def dry_run(req: DryRunRequest):
    parsed = urlparse(str(req.url))
    domain = parsed.netloc.lower()

    if domain not in SUPPORTED_DOMAINS:
        raise HTTPException(status_code=400, detail="Domain not supported")

    # определим сайт-короткое имя для parser
    if "ozon.ru" in domain:
        site = "ozon"
    elif "wildberries.ru" in domain:
        site = "wb"
    else:
        site = None

    # рендерим страницу и ждём специфичных селекторов для сайта
    html, screenshot = await render_page(str(req.url), headless=True, site=site)

    # LLM — fallback (не полагаемся полностью для известных сайтов)
    selectors = ask_llm_for_selectors(html)

    # если сайт известен — используем надёжный селектор
    if site == "ozon":
        price_selector = "span.tsHeadline600Large"
    elif site == "wb":
        # используем селектор по вхождению класса (устойчивее)
        price_selector = "h3[class*='color_danger']"
    else:
        price_selector = (
            selectors.get("price", "").split(",")[0] if selectors.get("price") else None
        )

    availability_selector = (
        selectors.get("availability", "").split(",")[0]
        if selectors.get("availability")
        else ""
    )

    # извлекаем данные, передаём site, чтобы extract_by_selector мог применять site-правила
    price_raw = extract_by_selector(html, price_selector or None, site=site)
    availability_raw = extract_by_selector(
        html, availability_selector or None, site=site
    )

    # НАДЁЖНО: ещё раз выделяем первую цену (idempotent) — чтобы на 100% убрать конкатенации
    price_raw = extract_first_price(price_raw) if price_raw else ""

    # нормализация цены — безопасно превращаем в int
    cleaned = re.sub(r"[^\d]", "", price_raw or "")
    price_value = int(cleaned) if cleaned else None
    price_result = (
        PriceResult(value=price_value, currency="RUB", raw=price_raw)
        if price_value
        else None
    )

    availability = availability_raw if availability_raw else "unknown"

    return DryRunResponse(
        domain=domain,
        price=price_result,
        availability=availability,
        selectors_used={"price": price_selector, "availability": availability_selector},
        selectors_source="llm",
        llm_confidence=selectors.get("confidence", 0),
        snapshot_id=None,
    )
