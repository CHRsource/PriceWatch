"""Wildberries parser using SeleniumBase"""

import logging
import os
import tempfile
import time
from typing import Any, Dict, Optional

from .utils import (
    clean_generic_text,
    clean_price_text,
    extract_first_price,
    extract_price_value,
)

logger = logging.getLogger(__name__)

# Wildberries-specific selectors
WB_PRICE_SELECTORS = [
    "h3[class*='color_danger']",
    "h2[class*='color_danger']",
    "h2[class*='mo-typography_variant_title2']",
]

WB_TITLE_SELECTORS = [
    "h3",
]


def parse_wildberries(sb, url: str, timeout: int = 60) -> Dict[str, Any]:
    """
    Parse Wildberries product page with CDP Mode support

    Args:
        sb: SeleniumBase driver instance
        url: Product URL to parse
        timeout: Maximum time to wait for page load (seconds)

    Returns:
        Dictionary with parsed data: {
            'price': str,
            'price_value': int,
            'product_name': str,
            'in_stock': bool,
            'screenshot': bytes,
            'error': Optional[str]
        }
    """
    result = {
        "price": None,
        "price_value": None,
        "product_name": None,
        "in_stock": None,
        "screenshot": None,
        "error": None,
    }

    # Check if CDP Mode is active (WebDriver disconnected)
    is_cdp_mode = not sb.is_connected() if hasattr(sb, "is_connected") else False

    try:
        logger.info(f"[WB] Parsing page: {url}")
        if is_cdp_mode:
            logger.info("[WB] Using CDP Mode for parsing")

        # Note: Navigation is handled by BrowserSession.navigate_to()
        # which calls activate_cdp_mode if CDP is enabled
        # So we don't need to call sb.open() here

        # Wait for page to load - wait for h3 element to appear
        logger.info("[WB] Waiting for page to load...")
        try:
            # Wait for h3 element (used for both title and price)
            sb.wait_for_element_present("//h3", timeout=timeout)
            logger.info("[WB] Page loaded - h3 element found")
            # Additional short wait for dynamic content to stabilize
            time.sleep(1)
        except Exception as e:
            logger.warning(f"[WB] Timeout waiting for h3 element: {e}")
            # Continue anyway, but page might not be fully loaded

        # Extract product name directly via SeleniumBase
        product_name = _extract_product_name_sb(sb, is_cdp_mode)
        if product_name:
            result["product_name"] = product_name
            logger.info(f"[WB] Product name: {product_name[:80]}...")

            # Highlight element in CDP mode for visual confirmation
            if is_cdp_mode:
                try:
                    sb.cdp.flash("h1", loops=2)
                except Exception:
                    pass
        else:
            logger.warning("[WB] Product name not found")

        # Extract price directly via SeleniumBase
        price_text = _extract_price_sb(sb, is_cdp_mode)
        if price_text:
            result["price"] = price_text
            result["price_value"] = extract_price_value(price_text)
            result["in_stock"] = True
            logger.info(f"[WB] Price extracted: {price_text}")

            # Highlight price in CDP mode
            if is_cdp_mode:
                try:
                    sb.cdp.flash(WB_PRICE_SELECTORS[0], loops=2)
                except Exception:
                    pass
        else:
            result["in_stock"] = False
            logger.warning("[WB] Price not found")

        # Capture screenshot
        try:
            # Create temporary file for screenshot
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp_file:
                tmp_path = tmp_file.name

            # Save screenshot using SeleniumBase method
            sb.save_screenshot(tmp_path)

            # Read the screenshot bytes
            with open(tmp_path, "rb") as f:
                screenshot = f.read()

            # Clean up temp file
            os.unlink(tmp_path)

            result["screenshot"] = screenshot
            # logger.info(f"[WB] Screenshot captured: {len(screenshot)} bytes")
        except Exception as e:
            logger.error(f"[WB] Failed to capture screenshot: {e}")

    except Exception as e:
        logger.error(f"[WB] Error parsing page: {e}", exc_info=True)
        result["error"] = str(e)
        result["in_stock"] = False

    return result


def _extract_product_name_sb(sb, is_cdp_mode: bool) -> Optional[str]:
    """
    Extract product name using SeleniumBase methods only
    """
    logger.debug("[WB] Extracting product name via SeleniumBase")

    # Try title selectors
    for selector in WB_TITLE_SELECTORS:
        try:
            if sb.is_element_present(selector):
                if is_cdp_mode:
                    text = sb.cdp.get_text(selector)
                else:
                    text = sb.get_text(selector)

                if text and len(text) > 10:
                    cleaned = clean_generic_text(text)
                    if cleaned:
                        logger.debug(
                            f"[WB] Found product name with selector {selector}"
                        )
                        return cleaned
        except Exception as e:
            logger.debug(f"[WB] Selector {selector} failed: {e}")
            continue

    # Try meta tags
    meta_selectors = [
        "meta[property='og:title']",
        "meta[name='og:title']",
        "meta[property='twitter:title']",
    ]

    for selector in meta_selectors:
        try:
            if sb.is_element_present(selector):
                content = sb.get_attribute(selector, "content")
                if content:
                    cleaned = clean_generic_text(content)
                    if cleaned:
                        logger.debug(f"[WB] Found product name in meta tag {selector}")
                        return cleaned
        except Exception as e:
            logger.debug(f"[WB] Meta selector {selector} failed: {e}")
            continue

    # Fallback to title tag
    try:
        if sb.is_element_present("title"):
            if is_cdp_mode:
                text = sb.cdp.get_text("title")
            else:
                text = sb.get_text("title")

            if text:
                cleaned = clean_generic_text(text)
                if cleaned:
                    logger.debug("[WB] Found product name in title tag")
                    return cleaned
    except Exception as e:
        logger.debug(f"[WB] Title tag extraction failed: {e}")

    return None


def _extract_price_sb(sb, is_cdp_mode: bool) -> str:
    """
    Extract price using SeleniumBase methods only
    """
    logger.debug("[WB] Extracting price via SeleniumBase")

    # Try WB-specific price selectors
    for selector in WB_PRICE_SELECTORS:
        try:
            if sb.is_element_present(selector):
                if is_cdp_mode:
                    text = sb.cdp.get_text(selector)
                else:
                    text = sb.get_text(selector)

                if text and any(c.isdigit() for c in text):
                    cleaned = clean_price_text(text)
                    price = extract_first_price(cleaned)
                    if price:
                        logger.debug(
                            f"[WB] Found price with selector {selector}: {price}"
                        )
                        return price
        except Exception as e:
            logger.debug(f"[WB] Price selector {selector} failed: {e}")
            continue

    logger.debug("[WB] No price found with specific selectors")
    return ""
