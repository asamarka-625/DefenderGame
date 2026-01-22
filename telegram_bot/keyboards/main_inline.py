# Внешние зависимости
from aiogram.types import WebAppInfo
from aiogram.utils.keyboard import InlineKeyboardBuilder
# Внутренние модули
from telegram_bot.core import cfg


# Создаем инлайн кнопки выбора места вакансии
async def get_main_keyboard():
    builder = InlineKeyboardBuilder()

    builder.button(
        text="Открыть приложение",
        web_app=WebAppInfo(url=cfg.URL_GAME)
    )

    return builder.as_markup()