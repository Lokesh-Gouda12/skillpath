from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_or_404
from ..models import CareerRole, Skill, StudentProfile, User, UserSkill, now
from ..schemas import ProfileIn, UserOut, UserSkillIn
from ..services.engine import log, user_skills_list

router = APIRouter(prefix="/profile", tags=["1. Student Profile"])
FIELDS = ["education", "college", "branch", "grad_year", "bio", "github_url", "linkedin_url", "target_role_id"]


def _profile(db: Session, user: User) -> StudentProfile:
    if not user.profile:
        user.profile = StudentProfile()
        db.commit()
    return user.profile


def _view(db: Session, user: User) -> dict:
    p = _profile(db, user)
    data = {f: getattr(p, f) for f in FIELDS}
    skills = user_skills_list(db, user.id)
    filled = sum(1 for f in FIELDS if data[f] not in (None, "")) + (1 if skills else 0)
    return {
        "user": UserOut.model_validate(user), "profile": data,
        "target_role": p.target_role.title if p.target_role else None,
        "passport_slug": p.passport_slug, "passport_public": p.passport_public,
        "completion_percent": round(100 * filled / (len(FIELDS) + 1)),
        "skills": skills,
    }


@router.get("")
def get_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _view(db, user)


@router.put("")
def update_profile(data: ProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = _profile(db, user)
    changes = data.model_dump(exclude_unset=True)
    if changes.get("target_role_id") is not None:
        role = get_or_404(db, CareerRole, changes["target_role_id"], "Role")
        if not role.is_active:
            raise HTTPException(400, "This role is not available")
    for k, v in changes.items():
        setattr(p, k, v)
    log(db, user.id, "update_profile")
    db.commit()
    return _view(db, user)


@router.get("/skills")
def my_skills(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return user_skills_list(db, user.id)


@router.post("/skills", status_code=201)
def add_skill(data: UserSkillIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Self-declare a skill. Verified skills can only change by retaking the assessment."""
    skill = get_or_404(db, Skill, data.skill_id, "Skill")
    row = db.scalar(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.skill_id == skill.id))
    if row and row.verified:
        raise HTTPException(400, "This skill is verified by an assessment. Retake the quiz to change it.")
    if row:
        row.level, row.source, row.updated_at = data.level, "self", now()
    else:
        db.add(UserSkill(user_id=user.id, skill_id=skill.id, level=data.level, source="self"))
    log(db, user.id, "add_skill")
    db.commit()
    return user_skills_list(db, user.id)


@router.delete("/skills/{skill_id}")
def remove_skill(skill_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.scalar(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.skill_id == skill_id))
    if not row:
        raise HTTPException(404, "Skill not in your profile")
    db.delete(row)
    db.commit()
    return {"message": "Removed"}