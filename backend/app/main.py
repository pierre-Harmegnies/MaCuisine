from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import close_db, connect_db
from app.routers import articles, bring, calories, export, images, import_recipe, menu, menu_pdf, recipe_pdf, recipes, scrape, shopping, stock, suggest, upload


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()


app = FastAPI(title="Gestion de Cuisine", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

app.include_router(recipes.router, prefix="/api/recipes", tags=["recipes"])
app.include_router(images.router, prefix="/api/recipes", tags=["images"])
app.include_router(recipe_pdf.router, prefix="/api/recipes", tags=["recipes"])
app.include_router(import_recipe.router, prefix="/api/extract", tags=["extraction"])
app.include_router(upload.router, prefix="/api/extract", tags=["extraction"])
app.include_router(scrape.router, prefix="/api/extract", tags=["extraction"])
app.include_router(shopping.router, prefix="/api/shopping", tags=["shopping"])
app.include_router(menu.router, prefix="/api/menus", tags=["menus"])
app.include_router(menu_pdf.router, prefix="/api/menus", tags=["menus"])
app.include_router(articles.router, prefix="/api/articles", tags=["articles"])
app.include_router(stock.router, prefix="/api/stock", tags=["stock"])
app.include_router(calories.router, prefix="/api/calories", tags=["calories"])
app.include_router(suggest.router, prefix="/api/suggest", tags=["suggestions"])
app.include_router(export.router, prefix="/api", tags=["export"])
app.include_router(bring.router, prefix="/api/bring", tags=["bring"])


@app.get("/api/health")
async def health():
    return {"status": "ok"}
