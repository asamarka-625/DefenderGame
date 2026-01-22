# Внешние зависимости
from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
# Внутренние модули


router = APIRouter()
templates = Jinja2Templates(directory="web_app/templates")


# Главная страница
@router.get("/", response_class=HTMLResponse)
async def main_page(request: Request):
    context = {
        "request": request
    }

    return templates.TemplateResponse('game.html', context=context)