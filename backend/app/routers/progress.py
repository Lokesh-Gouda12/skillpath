from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Attempt, RoadmapItem, StudentProfile, User, UserSkill
from ..schemas import PassportVisibilityIn
from ..services import engine

router = APIRouter(prefix="/progress", tags=["7. Progress and Skill Passport"])
public_router = APIRouter(prefix="/public", tags=["7. Progress and Skill Passport"])


@router.get("/dashboard")
def dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    skills = db.scalars(select(UserSkill).where(UserSkill.user_id == user.id)).all()
    levels = {s.skill_id: s.level for s in skills}
    role = user.profile.target_role if user.profile else None

    by_cat = defaultdict(list)
    for s in skills:
        by_cat[s.skill.category].append(s.level)

    roadmap, next_step, readiness = None, None, None
    if role:
        readiness = engine.role_match(role, levels)
        view = engine.roadmap_view(db, user.id, role)
        roadmap = {k: view[k] for k in ("total_items", "completed_items", "completion_percent", "remaining_hours")}
        next_step = next((i for i in view["items"] if i["status"] != "done"), None)

    attempts = db.scalars(select(Attempt).where(Attempt.user_id == user.id, Attempt.submitted_at.is_not(None))
                          .order_by(Attempt.submitted_at.desc()).limit(5)).all()
    return {
        "name": user.full_name,
        "target_role": role.title if role else None,
        "readiness_score": readiness,  # the single headline number
        "skills_total": len(skills),
        "skills_verified": sum(1 for s in skills if s.verified),
        "average_level": round(sum(levels.values()) / len(levels), 2) if levels else 0,
        "streak_days": engine.streak_days(db, user.id),
        "roadmap": roadmap,
        "next_step": next_step,
        "category_breakdown": [{"category": c, "skills": len(v), "avg_level": round(sum(v) / len(v), 2)}
                               for c, v in sorted(by_cat.items())],
        "recent_attempts": [{"skill": a.skill.name, "score_percent": a.score_pct,
                             "level": engine.LEVELS[a.level_awarded or 0],
                             "submitted_at": a.submitted_at} for a in attempts],
    }


def _passport(db: Session, user: User) -> dict:
    p = user.profile
    skills = db.scalars(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.verified.is_(True))
                        .order_by(UserSkill.level.desc())).all()
    done = db.scalars(select(RoadmapItem).where(RoadmapItem.user_id == user.id,
                                                RoadmapItem.status == "done")).all()
    quizzes = db.scalars(select(Attempt).where(Attempt.user_id == user.id, Attempt.submitted_at.is_not(None))).all()
    levels = engine.get_levels(db, user.id)
    badges = []
    if quizzes:
        badges.append("First Assessment")
    if len(skills) >= 5:
        badges.append("5 Verified Skills")
    if any(s.level == 3 for s in skills):
        badges.append("Advanced Expert")
    if len(done) >= 5:
        badges.append("Roadmap Achiever")
    return {
        "name": user.full_name, "college": p.college if p else None, "branch": p.branch if p else None,
        "grad_year": p.grad_year if p else None,
        "github_url": p.github_url if p else None, "linkedin_url": p.linkedin_url if p else None,
        "target_role": p.target_role.title if p and p.target_role else None,
        "readiness_score": engine.role_match(p.target_role, levels) if p and p.target_role else None,
        "verified_skills": [{"skill": s.skill.name, "category": s.skill.category,
                             "level": engine.LEVELS[s.level], "score_percent": s.score_pct,
                             "verified_on": s.updated_at} for s in skills],
        "assessments_taken": len(quizzes), "roadmap_steps_completed": len(done), "badges": badges,
    }


@router.get("/passport")
def my_passport(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Skill Passport: only ASSESSMENT-VERIFIED skills appear, so it is trustworthy proof."""
    data = _passport(db, user)
    data.update({"is_public": user.profile.passport_public,
                 "public_url_path": f"/public/passport/{user.profile.passport_slug}"})
    return data


@router.put("/passport/visibility")
def set_visibility(data: PassportVisibilityIn, user: User = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    user.profile.passport_public = data.public
    db.commit()
    return {"is_public": data.public, "public_url_path": f"/public/passport/{user.profile.passport_slug}"}


@public_router.get("/passport/{slug}")
def public_passport(slug: str, db: Session = Depends(get_db)):
    """No login needed - recruiters open the shared link."""
    profile = db.scalar(select(StudentProfile).where(StudentProfile.passport_slug == slug,
                                                     StudentProfile.passport_public.is_(True)))
    if not profile:
        raise HTTPException(404, "Passport not found or not public")
    return _passport(db, profile.user)