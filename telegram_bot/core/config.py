# Внешние зависимости
import os
from dataclasses import dataclass, field
from dotenv import load_dotenv


load_dotenv(dotenv_path="bot.env")


@dataclass
class Config:
    TELEGRAM_BOT_TOKEN: str = field(default_factory=lambda: os.getenv("TELEGRAM_BOT_TOKEN"))
    URL_GAME: str = field(default_factory=lambda : os.getenv("URL_GAME"))

_instance = None


def get_config() -> Config:
    global _instance
    if _instance is None:
        _instance = Config()

    return _instance