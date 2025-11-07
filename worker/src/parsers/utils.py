"""Utility functions for parsing and text processing"""

import re
from typing import Optional


def clean_price_text(text: Optional[str]) -> str:
    """Clean price text from special spaces and normalize whitespace"""
    if not text:
        return ""
    text = text.replace("\u2009", " ").replace("\u202f", " ").replace("\xa0", " ")
    return " ".join(text.split())


def clean_generic_text(text: Optional[str]) -> str:
    """Clean and normalize generic text"""
    if not text:
        return ""
    return " ".join(text.split())


def numeric_value(text: str) -> int:
    """Extract numeric value from text"""
    digits = re.sub(r"[^\d]", "", text or "")
    try:
        return int(digits)
    except:
        return 0


def looks_like_size_or_code(text: str) -> bool:
    """Check if text looks like a size (XL, EU, etc.) or product code"""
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
    """Extract first price from text with currency symbols"""
    if not text:
        return ""
    matches = re.findall(
        r"\d[\d\s\u00A0\u2009\u202F]*\s*(?:₽|руб|RUB)", text, flags=re.IGNORECASE
    )
    if matches:
        return clean_price_text(matches[0])
    numbers = re.findall(r"\d{2,}", text)
    if numbers:
        return numbers[0]
    return ""


def extract_price_value(price_text: str) -> Optional[int]:
    """
    Extract numeric price value from text
    
    Args:
        price_text: Text containing price (e.g., "1 234 ₽")
        
    Returns:
        Integer price value or None if not found
    """
    if not price_text:
        return None
    
    cleaned = re.sub(r"[^\d]", "", price_text)
    if cleaned:
        try:
            return int(cleaned)
        except:
            pass
    return None
