// Утилиты для работы с часовыми поясами

/**
 * Маппинг IANA таймзон на формат МСК для отображения
 */
export const TIMEZONE_DISPLAY_MAP: Record<string, string> = {
    "Europe/Kaliningrad": "МСК-1",
    "Europe/Moscow": "МСК",
    "Europe/Samara": "МСК+1",
    "Asia/Yekaterinburg": "МСК+2",
    "Asia/Omsk": "МСК+3",
    "Asia/Krasnoyarsk": "МСК+4",
    "Asia/Irkutsk": "МСК+5",
    "Asia/Yakutsk": "МСК+6",
    "Asia/Vladivostok": "МСК+7",
    "Asia/Magadan": "МСК+8",
    "Asia/Kamchatka": "МСК+9",
}

/**
 * Список поддерживаемых русских таймзон с описанием
 */
export const RUSSIAN_TIMEZONES = [
    { value: "Europe/Kaliningrad", label: "МСК-1 (Калининград, UTC+2)" },
    { value: "Europe/Moscow", label: "МСК (Москва, UTC+3)" },
    { value: "Europe/Samara", label: "МСК+1 (Самара, UTC+4)" },
    { value: "Asia/Yekaterinburg", label: "МСК+2 (Екатеринбург, UTC+5)" },
    { value: "Asia/Omsk", label: "МСК+3 (Омск, UTC+6)" },
    { value: "Asia/Krasnoyarsk", label: "МСК+4 (Красноярск, UTC+7)" },
    { value: "Asia/Irkutsk", label: "МСК+5 (Иркутск, UTC+8)" },
    { value: "Asia/Yakutsk", label: "МСК+6 (Якутск, UTC+9)" },
    { value: "Asia/Vladivostok", label: "МСК+7 (Владивосток, UTC+10)" },
    { value: "Asia/Magadan", label: "МСК+8 (Магадан, UTC+11)" },
    { value: "Asia/Kamchatka", label: "МСК+9 (Камчатка, UTC+12)" },
]

/**
 * Преобразует IANA таймзону в формат МСК для отображения
 * @param ianaTimezone - таймзона в формате IANA (например, "Europe/Moscow")
 * @returns строка в формате МСК (например, "МСК") или исходная строка, если не найдено
 */
export function formatTimezoneForDisplay(ianaTimezone: string): string {
    return TIMEZONE_DISPLAY_MAP[ianaTimezone] || ianaTimezone
}

/**
 * Получает таймзону браузера пользователя
 * @param fallback - таймзона по умолчанию, если не удалось определить
 * @returns IANA таймзона
 */
export function getBrowserTimezone(fallback = "Europe/Moscow"): string {
    try {
        const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone
        // Проверяем, поддерживается ли таймзона браузера
        const isSupported = RUSSIAN_TIMEZONES.some(tz => tz.value === browserTimezone)
        return isSupported ? browserTimezone : fallback
    } catch {
        return fallback
    }
}
