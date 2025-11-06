# worker/src/extractor/parser.py
import re
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Iterable, Optional

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

# Глобальный executor для запуска синхронного кода в потоках
executor = ThreadPoolExecutor(max_workers=2)


def render_page_sync(
    url: str, headless: bool = True, timeout: int = 60000, site: Optional[str] = None
):
    """Синхронная версия рендеринга страницы"""
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=headless,
                args=[
                    "--disable-blink-features=AutomationControlled",
                    "--disable-dev-shm-usage",
                    "--no-sandbox",
                ],
            )
            context = browser.new_context(
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                )
            )

            context.add_init_script(
                """
                Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
            """
            )
            page = context.new_page()

            # Навигация
            page.goto(url, timeout=timeout, wait_until="domcontentloaded")

            # Ждем загрузки
            time.sleep(2)

            # Ожидание селекторов
            try:
                if site and "ozon" in site.lower():
                    page.wait_for_selector(
                        "span[class*='tsHeadline600Large'], span.tsHeadline600Large",
                        timeout=8000,
                    )
                elif site and ("wildberries" in site.lower() or site == "wb"):
                    page.wait_for_selector(
                        "h3[class*='color_danger'], h3[class*='mo-typography_color_danger']",
                        timeout=12000,
                    )
            except:
                pass

            html = page.content()
            screenshot = None
            try:
                screenshot = page.screenshot(full_page=True)
            except:
                pass

            browser.close()
            return html, screenshot
    except Exception as e:
        print(f"Error in render_page_sync: {e}")
        return None, None


async def render_page(
    url: str, headless: bool = True, timeout: int = 60000, site: Optional[str] = None
):
    """Асинхронная обертка вокруг синхронной функции"""
    import asyncio

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        executor, render_page_sync, url, headless, timeout, site
    )


# Остальные функции остаются без изменений
def _clean_price_text(text: Optional[str]) -> str:
    if not text:
        return ""
    text = text.replace("\u2009", " ").replace("\u202f", " ").replace("\xa0", " ")
    return " ".join(text.split())


def _clean_generic_text(text: Optional[str]) -> str:
    if not text:
        return ""
    return " ".join(text.split())


def numeric_value(text: str) -> int:
    digits = re.sub(r"[^\d]", "", text or "")
    try:
        return int(digits)
    except:
        return 0


def looks_like_size_or_code(text: str) -> bool:
    if not text:
        return False
    if "/" in text:
        return True
    if re.search(r"\b(RU|XL|XS|S|M|L|XXL|EU|US|UK)\b", text, flags=re.IGNORECASE):
        if re.search(r"\d", text):
            return True
    letters = re.findall(r"[A-Za-zА-Яа-яЁё]{2,}", text)
    if len(" ".join(letters)) > 10:
        return True
    return False


def extract_first_price(text: str) -> str:
    if not text:
        return ""
    matches = re.findall(
        r"\d[\d\s\u00A0\u2009\u202F]*\s*(?:₽|руб|RUB)", text, flags=re.IGNORECASE
    )
    if matches:
        return _clean_price_text(matches[0])
    numbers = re.findall(r"\d{2,}", text)
    if numbers:
        return numbers[0]
    return ""


def _iter_elements(soup: BeautifulSoup, selectors: Iterable[str]) -> Iterable[str]:
    for selector in selectors:
        if selector == "title":
            if soup.title:
                yield soup.title.get_text(" ", strip=True)
            continue
        try:
            element = soup.select_one(selector)
        except Exception:
            element = None
        if element:
            yield element.get_text(" ", strip=True)


def extract_product_name(html: str, site: Optional[str] = None) -> Optional[str]:
    if not html:
        return None

    soup = BeautifulSoup(html, "html.parser")

    selectors: list[str] = []
    if site and "ozon" in site.lower():
        selectors.extend([
            "h1",
            "h1 span",
            "div[data-widget='webProductHeading'] h1",
        ])
    if site and ("wildberries" in site.lower() or site == "wb"):
        selectors.extend([
            "h3",
            "h1",
            "h2",
        ])

    selectors.extend([
        "meta[property='og:title']",
        "meta[name='og:title']",
        "meta[property='twitter:title']",
        "title",
        "h1",
        "h2",
        "h3",
    ])

    for text in _iter_elements(soup, selectors):
        cleaned = _clean_generic_text(text)
        if cleaned:
            return cleaned

    return None


def extract_by_selector(
    html: str, selector: str = None, site: Optional[str] = None
) -> str:
    soup = BeautifulSoup(html, "html.parser")

    if selector:
        try:
            el = soup.select_one(selector)
            if el:
                raw = _clean_price_text(el.get_text(" ", strip=True))
                if re.search(r"\d", raw) and not looks_like_size_or_code(raw):
                    fp = extract_first_price(raw)
                    if fp:
                        return fp
        except Exception:
            pass

    if site and "ozon" in site.lower():
        ozon_selectors = [
            "span.tsHeadline600Large",
            "span[class*='tsHeadline600Large']",
            "span[class*='pdp_'] span.tsHeadline600Large",
            "div.pdp_f1b span.tsHeadline600Large",
            "span[class*='pdp_b7f']",
        ]
        for s in ozon_selectors:
            try:
                el = soup.select_one(s)
                if el:
                    raw = _clean_price_text(el.get_text(" ", strip=True))
                    if (
                        raw
                        and not looks_like_size_or_code(raw)
                        and re.search(r"\d", raw)
                    ):
                        fp = extract_first_price(raw)
                        if fp:
                            return fp
            except:
                continue

    if site and ("wildberries" in site.lower() or site == "wb"):
        wb_selectors = [
            "h3[class*='color_danger']",
            "h3[class*='mo-typography_color_danger']",
            "div.price-block h3",
        ]
        for s in wb_selectors:
            try:
                el = soup.select_one(s)
                if el:
                    raw = _clean_price_text(el.get_text(" ", strip=True))
                    if (
                        raw
                        and not looks_like_size_or_code(raw)
                        and re.search(r"\d", raw)
                    ):
                        fp = extract_first_price(raw)
                        if fp:
                            return fp
            except:
                continue

    page_iter = soup.find_all(["span", "div", "h3", "p", "strong", "b"], recursive=True)
    for el in page_iter:
        text = _clean_price_text(el.get_text(" ", strip=True))
        if not text or not re.search(r"\d", text):
            continue
        if looks_like_size_or_code(text):
            continue
        if re.search(r"(₽|руб|RUB)", text, flags=re.IGNORECASE):
            fp = extract_first_price(text)
            if fp:
                return fp

    return ""
