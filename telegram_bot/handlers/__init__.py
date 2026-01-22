# Внешние зависимости
from aiogram import Router
# Внутренние модули
from telegram_bot.handlers.main_handler import router as main_router


router = Router()
router.include_router(main_router)
