import os
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import init_db
from .routes.health import router as health_router
from .routes.auth import router as auth_router
from .routes.donations import router as donations_router
from .routes.ngo import router as ngo_router
from .routes.volunteer import router as volunteer_router
from .routes.admin import router as admin_router
from .routes.ai import router as ai_router
from .routes.geocoding import router as geocoding_router
from .routes.uploads import router as uploads_router, UPLOAD_ROOT
from .routes.notifications import router as notifications_router
from .routes.certificates import router as certificates_router
from .ai.classifier import load_category_model
from .utils.worker import background_inactivity_worker

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    os.makedirs(os.path.join(UPLOAD_ROOT, "donations"), exist_ok=True)
    os.makedirs(os.path.join(UPLOAD_ROOT, "pod"), exist_ok=True)

    try:
        load_category_model()
    except Exception as exc:
        print(f"Warning: Model preload failed during startup: {exc}")

    # Launch periodic automated radius expansion, inactivity reroute, and expiry worker
    worker_task = asyncio.create_task(background_inactivity_worker(interval_seconds=60))
    try:
        yield
    finally:
        worker_task.cancel()
        try:
            await worker_task
        except asyncio.CancelledError:
            pass

app = FastAPI(
    title="ResQ Food API",
    description=(
        "Backend API for ResQ Food Rescue Platform. "
        "Enforces JWT RBAC, PostgreSQL persistence, PoD OTP+Photo verification, "
        "background escalation workers, and CSR 80G PDF impact certificates."
    ),
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"https://.*\.netlify\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploaded image static directory
os.makedirs(UPLOAD_ROOT, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_ROOT), name="uploads")

# Mount API routers
app.include_router(health_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(donations_router, prefix="/api")
app.include_router(ngo_router, prefix="/api")
app.include_router(volunteer_router, prefix="/api")
app.include_router(admin_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(geocoding_router, prefix="/api")
app.include_router(uploads_router, prefix="/api")
app.include_router(notifications_router, prefix="/api")
app.include_router(certificates_router, prefix="/api")

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to the ResQ Food Rescue API",
        "docs_url": "/docs",
        "health_check": "/api/health"
    }
