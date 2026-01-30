import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from src.config import ASSETS_DIR, LOGS_DIR
from src.server.database import init_db
from src.server.logger import setup_server_logger
from src.server.middleware.cors import UnifiedCORSMiddleware
from src.server.routers import auth, behaviors, export, prompts, scenes, sounds, sprites, system

# Setup logging
logger = setup_server_logger(LOGS_DIR)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup/shutdown events."""
    # Startup
    init_db()

    # Seed default user assets with community samples
    from src.server.dependencies import seed_user_assets

    seed_user_assets("default")

    yield
    # Shutdown (nothing needed currently)


def create_app() -> FastAPI:
    """Application Factory to create and configure the FastAPI app."""
    app = FastAPI(title="Papeterie Engine Editor", lifespan=lifespan)

    # Include Asset Router BEFORE mounting static files to allow interception
    app.include_router(sprites.asset_router)

    # Mount static files
    app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")

    # The unified CORS middleware handles both API and Assets
    app.add_middleware(UnifiedCORSMiddleware)

    # Include Routers
    app.include_router(auth.router, prefix="/api")
    app.include_router(sprites.router, prefix="/api")
    app.include_router(scenes.router, prefix="/api")
    app.include_router(system.router, prefix="/api")
    app.include_router(behaviors.router, prefix="/api")
    app.include_router(sounds.router, prefix="/api")
    app.include_router(prompts.router, prefix="/api")
    app.include_router(export.router)  # /api/export has prefix defined in router

    @app.get("/")
    async def root():
        return {"message": "Papeterie Engine API is running"}

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        """Sanitize HTTP exceptions to avoid leaking details."""
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail},
        )

    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        """Catch-all exception handler to prevent traceback leakage."""
        logger.error(f"Unhandled error: {exc}\n{traceback.format_exc()}")
        return JSONResponse(
            status_code=500,
            content={
                "detail": "Internal Server Error. Please contact support if the issue persists."
            },
        )

    return app
