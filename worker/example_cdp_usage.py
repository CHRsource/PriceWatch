"""
Пример использования CDP режима в основном пайплайне

Демонстрирует как BrowserSession автоматически активирует CDP Mode
"""

from parsers.browser_session import BrowserSession
from parsers.ozon_parser import parse_ozon
from parsers.wildberries_parser import parse_wildberries

# Пример 1: Парсинг Ozon с CDP Mode
def example_ozon_parsing():
    """Пример парсинга Ozon с автоматической активацией CDP"""
    
    # Создаем сессию (CDP включен по умолчанию)
    session = BrowserSession()
    session.start()
    
    print("🐙 CDP Mode активен по умолчанию")
    print(f"   use_cdp = {session.use_cdp}")
    print(f"   uc = {session.uc_toggle}")
    
    # URL товара для тестирования
    url = "https://www.ozon.ru/product/noutbuk-apple-macbook-air-13-2024-m3-16-gb-256-gb-ssd-seryy-kosmos-1499194388/"
    
    # Навигация автоматически активирует CDP Mode
    print(f"\n📍 Навигация к: {url}")
    session.navigate_to(url)
    
    # Проверяем что CDP активен
    print(f"✅ CDP активен: {session.is_cdp_active()}")
    
    # Получаем драйвер и парсим
    sb = session.get_driver()
    print(f"🔌 WebDriver подключен: {sb.is_connected()}")
    
    # Парсер автоматически определит что CDP активен
    result = parse_ozon(sb, url)
    
    print("\n📊 Результаты парсинга:")
    print(f"   Товар: {result['product_name']}")
    print(f"   Цена: {result['price']}")
    print(f"   В наличии: {result['in_stock']}")
    print(f"   Ошибка: {result['error']}")
    
    # Закрываем сессию
    session.close()
    print("\n✅ Сессия закрыта")


# Пример 2: Парсинг Wildberries с CDP Mode
def example_wildberries_parsing():
    """Пример парсинга Wildberries с автоматической активацией CDP"""
    
    session = BrowserSession()
    session.start()
    
    # URL товара Wildberries
    url = "https://www.wildberries.ru/catalog/12345678/detail.aspx"
    
    print(f"📍 Навигация к WB: {url}")
    session.navigate_to(url)
    
    sb = session.get_driver()
    result = parse_wildberries(sb, url)
    
    print("\n📊 Результаты парсинга WB:")
    print(f"   Товар: {result['product_name']}")
    print(f"   Цена: {result['price']}")
    
    session.close()


# Пример 3: Отключение CDP Mode
def example_without_cdp():
    """Пример работы без CDP Mode"""
    
    # Создаем сессию с отключенным CDP
    session = BrowserSession(use_cdp=False)
    session.start()
    
    print("⚠️ CDP Mode отключен")
    print(f"   use_cdp = {session.use_cdp}")
    
    url = "https://www.ozon.ru/product/..."
    session.navigate_to(url)
    
    # CDP не будет активирован
    print(f"❌ CDP активен: {session.is_cdp_active()}")
    
    sb = session.get_driver()
    print(f"🔌 WebDriver подключен: {sb.is_connected()}")
    
    session.close()


# Пример 4: Context Manager
def example_with_context_manager():
    """Пример использования с context manager"""
    
    with BrowserSession() as session:
        print("🐙 Сессия создана через context manager")
        
        url = "https://www.ozon.ru/product/..."
        session.navigate_to(url)
        
        sb = session.get_driver()
        result = parse_ozon(sb, url)
        
        print(f"✅ Результат: {result['product_name']}")
    
    # Сессия автоматически закроется при выходе из блока with


# Пример 5: Проверка параметров браузера
def example_browser_params():
    """Демонстрация параметров браузера"""
    
    session = BrowserSession()
    session.start()
    
    print("⚙️ Параметры браузера:")
    print("   uc=True              ✅ Undetected Chrome")
    print("   locale='ru'          ✅ Русская локаль")
    print("   ad_block=True        ✅ Блокировка рекламы")
    print("   test=False           ✅ НЕ тестовый режим")
    print("   headless=False       ✅ Браузер отображается")
    print("   use_cdp=True         ✅ CDP Mode включен")
    
    session.close()


if __name__ == "__main__":
    print("\n" + "="*80)
    print("🐙 ПРИМЕРЫ ИСПОЛЬЗОВАНИЯ CDP MODE В ПАЙПЛАЙНЕ")
    print("="*80 + "\n")
    
    print("Раскомментируйте нужный пример для запуска:\n")
    
    # Раскомментируйте нужный пример:
    
    # example_ozon_parsing()
    # example_wildberries_parsing()
    # example_without_cdp()
    # example_with_context_manager()
    # example_browser_params()
    
    print("\n💡 Выберите пример и раскомментируйте его")
    print("📚 Полная документация: docs/CDP_MODE_INTEGRATION.md")
    print("📖 Краткая инструкция: CDP_MODE_QUICKSTART.txt")
