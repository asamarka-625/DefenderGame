# Внешние зависимости
from fastapi import APIRouter
# Внутренние модули
from web_app.src.routers.html_router import router as html_router


router = APIRouter()
router.include_router(html_router)
