# Внешние зависимости
from aiogram import Router
from aiogram.filters import StateFilter, Command
from aiogram.types import Message
from aiogram.fsm.context import FSMContext
# Внутренние модули
from telegram_bot.keyboards import get_main_keyboard

router = Router()


# Стартовая команда
@router.message(StateFilter('*'), Command('start'))
async def start_command(message: Message, state: FSMContext):
    await state.clear()

    await message.answer(
        "Здравствуйте",
        reply_markup=await get_main_keyboard()
    )