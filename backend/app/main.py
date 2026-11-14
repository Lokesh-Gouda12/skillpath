from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine
from .routers import admin, assessment, auth, careers, flags, profile, progress, resume, roadmap
from .seed import seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # creates tables on first run
    with SessionLocal() as db:
        seed(db)  # admin account + starter skills, roles, questions, resources
    yield


app = FastAPI(title="SkillPath API", version="1.0.0",
              description="Skill-based career development system", lifespan=lifespan)

app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

for r in (auth.router, profile.router, resume.router, assessment.router, careers.router,
          roadmap.router, progress.router, progress.public_router, flags.router, admin.router):
    app.include_router(r)


@app.get("/", tags=["Health"])
def health():
    return {"status": "ok", "app": "SkillPath API", "docs": "/docs"}