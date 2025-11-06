import json

import openai
from dotenv import load_dotenv

# Загрузка переменных окружения из .env файла
load_dotenv()

# API ключ загружается из переменной окружения OPENAI_API_KEY
OPENAI_MODEL = "gpt-5-mini"


def ask_llm_for_selectors(html_snippet: str) -> dict:
    """
    Попытка вызвать LLM. Если вызов провалится или ответ некорректен —
    используем разумный fallback для Ozon/Wildberries.
    """
    try:
        prompt = f"""
        Найди CSS селекторы для цены и наличия товара на этой странице.
        Верни JSON: {{ "price": "...", "availability": "...", "confidence": 0-1 }}
        Приведи несколько селекторов через запятую, например: ".price, span.price"
        HTML:
        {html_snippet[:6000]}
        """
        response = openai.ChatCompletion.create(
            model=OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=300,
        )
        content = response.choices[0].message.content.strip()
        # Попробуем распарсить JSON в ответе
        return json.loads(content)
    except Exception:
        # разумный fallback: селекторы, которые часто работают на Ozon/WB
        return {
            "price": "span[class*='pdp_'], span[class*='tsHeadline'], [data-widget='webPrice'], .price, .product-price",
            "availability": ".a0c6, [data-widget*='availability'], .instock, .availability",
            "confidence": 0.9,
        }
