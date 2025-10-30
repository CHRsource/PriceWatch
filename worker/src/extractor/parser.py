import asyncio
import re
from typing import Optional

from bs4 import BeautifulSoup
from playwright.async_api import async_playwright


async def render_page(
    url: str, headless: bool = True, timeout: int = 60000, site: Optional[str] = None
):
    """
    Рендерим страницу с помощью Playwright и возвращаем HTML + (опциональный) скриншот.
    Если для сайта известен стабильный селектор цены, пробуем дождаться его.
    """
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=headless,
            args=[
                "--disable-blink-features=AutomationControlled",
                "--disable-dev-shm-usage",
                "--no-sandbox",
            ],
        )
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        )
        # немного маскировки автоматизации
        await context.add_init_script(
            """
            Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
            Object.defineProperty(navigator, 'plugins', { get: () => [1,2,3,4,5] });
        """
        )
        page = await context.new_page()

        # навигация — ждём DOMContentLoaded, затем явное ожидание селектора для сайта
        await page.goto(url, timeout=timeout, wait_until="domcontentloaded")
        try:
            # попробуем дождаться спокойной сети (но не критично)
            await page.wait_for_load_state("networkidle", timeout=30000)
        except:
            pass

        # Если мы знаем стабильный селектор для сайта — подождём его (увеличенный timeout для WB)
        try:
            if site and "ozon" in site.lower():
                await page.wait_for_selector(
                    "span[class*='tsHeadline600Large'], span.tsHeadline600Large",
                    timeout=8000,
                )
            elif site and ("wildberries" in site.lower() or site == "wb"):
                # увеличим timeout — sometimes detail.aspx загружается медленнее
                await page.wait_for_selector(
                    "h3[class*='color_danger'], h3[class*='mo-typography_color_danger']",
                    timeout=12000,
                )
        except:
            pass

        # общие селекторы цены — подождём один из них небольшое время
        possible_waits = [
            "[data-widget='webPrice']",
            "[data-widget='price']",
            "span[class*='pdp_']",
            "span[class*='tsHeadline']",
            ".price",
            ".product-price",
        ]
        for sel in possible_waits:
            try:
                await page.wait_for_selector(sel, timeout=3000)
                break
            except:
                continue

        html = await page.content()
        try:
            screenshot = await page.screenshot(full_page=True)
        except:
            screenshot = None

        await browser.close()
        return html, screenshot


def _clean_price_text(text: Optional[str]) -> str:
    """Очищаем строку: NBSP, thin space -> обычный пробел; убираем лишние переводы строк."""
    if not text:
        return ""
    text = text.replace("\u2009", " ").replace("\u202f", " ").replace("\xa0", " ")
    return " ".join(text.split())


def numeric_value(text: str) -> int:
    """Возвращает целое значение, извлечённое из текста (только цифры)."""
    digits = re.sub(r"[^\d]", "", text or "")
    try:
        return int(digits)
    except:
        return 0


def looks_like_size_or_code(text: str) -> bool:
    """
    Эвристика для отсеивания не-цен (размеры, коды).
    Вернёт True если текст похож на размер/код, а не на цену.
    """
    if not text:
        return False
    if "/" in text:
        return True
    if re.search(r"\b(RU|XL|XS|S|M|L|XXL|EU|US|UK)\b", text, flags=re.IGNORECASE):
        if re.search(r"\d", text):
            return True
    # слишком много букв подряд -> не цена
    letters = re.findall(r"[A-Za-zА-Яа-яЁё]{2,}", text)
    if len(" ".join(letters)) > 10:
        return True
    return False


def extract_first_price(text: str) -> str:
    """
    Из строки вида "6 125 ₽6 250 ₽82 700 ₽" возвращает первую корректную цену с ₽: "6 125 ₽".
    Если нет символа валюты, вернёт первое адекватное число.
    """
    if not text:
        return ""
    # ищем «число + ₽/руб/RUB»
    matches = re.findall(
        r"\d[\d\s\u00A0\u2009\u202F]*\s*(?:₽|руб|RUB)", text, flags=re.IGNORECASE
    )
    if matches:
        return _clean_price_text(matches[0])
    # fallback: первое большое число (>=2 цифр)
    numbers = re.findall(r"\d{2,}", text)
    if numbers:
        return numbers[0]
    return ""


def extract_by_selector(
    html: str, selector: str = None, site: Optional[str] = None
) -> str:
    """
    Извлекает цену (raw текст) с HTML страницы Ozon/Wildberries.
    Приоритет:
      1) если передан selector — используем его (и возвращаем первую цену внутри найденного текста)
      2) для Ozon — берём первый span.tsHeadline600Large (стабильный)
      3) для Wildberries — берём первый h3[class*='color_danger']
      4) fallback: проходим документ в порядке появления и возвращаем ПЕРВЫЙ подходящий кандидат с ₽/руб,
         затем первый числовой кандидат.
    Возвращает raw строку с ценой (например "2 150 ₽") или "".
    """
    soup = BeautifulSoup(html, "html.parser")

    # 1) если селектор передан — пробуем его
    if selector:
        try:
            el = soup.select_one(selector)
            if el:
                raw = _clean_price_text(el.get_text(" ", strip=True))
                if re.search(r"\d", raw) and not looks_like_size_or_code(raw):
                    # вернём первую корректную цену из этого текста
                    fp = extract_first_price(raw)
                    if fp:
                        return fp
        except Exception:
            pass

    # 2) для Ozon: устойчивые селекторы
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

    # 3) для Wildberries: используем селектор по вхождению в class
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

    # 4) fallback: поиск в документе в порядке появления (document order)
    #    — сначала элементы с валютой ₽/руб, затем просто числа
    page_iter = soup.find_all(["span", "div", "h3", "p", "strong", "b"], recursive=True)
    for el in page_iter:
        text = _clean_price_text(el.get_text(" ", strip=True))
        if not text or not re.search(r"\d", text):
            continue
        if looks_like_size_or_code(text):
            continue
        # если внутри текста присутствует валюта, вернём первую цену оттуда
        if re.search(r"(₽|руб|RUB)", text, flags=re.IGNORECASE):
            fp = extract_first_price(text)
            if fp:
                return fp

    # ещё попытка: JSON-like поля в HTML, часто содержат цену в чистом виде
    regex_numbers = re.findall(
        r'"\s*(?:price|currentPrice|finalPrice|amount|priceValue)\s*"\s*[:=]\s*["\']?(\d{2,})',
        html,
        flags=re.IGNORECASE,
    )
    if regex_numbers:
        return regex_numbers[0]

    return ""
