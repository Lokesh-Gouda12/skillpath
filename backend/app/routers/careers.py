from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_or_404
from ..models import CareerRole, Question, Resource, Skill, User
from ..schemas import WhatIfIn
from ..services import engine
from ..services.prep import build_prep_for_role

router = APIRouter(prefix="/careers", tags=["4 & 5. Recommendations and Skill Gap"])


@router.get("/public/catalog")
def public_catalog(db: Session = Depends(get_db)):
    """Public career & skill explorer endpoint (no login required)."""
    roles = db.scalars(
        select(CareerRole).where(CareerRole.is_active.is_(True)).order_by(CareerRole.demand_score.desc())
    ).all()
    skills = db.scalars(
        select(Skill).where(Skill.is_active.is_(True)).order_by(Skill.category, Skill.name)
    ).all()
    q_count = db.scalar(select(func.count(Question.id)).where(Question.is_active.is_(True))) or 0
    r_count = db.scalar(select(func.count(Resource.id)).where(Resource.is_active.is_(True))) or 0
    return {
        "stats": {
            "roles": len(roles),
            "skills": len(skills),
            "questions": q_count,
            "resources": r_count,
        },
        "roles": [engine.role_dict(r) for r in roles],
        "skills": [engine.skill_dict(s) for s in skills],
    }


@router.post("/public/simulate")
def public_simulate(data: WhatIfIn, db: Session = Depends(get_db)):
    """Public career match simulator so anyone can test their skills without signing up."""
    levels = {s.skill_id: s.level for s in data.skills}
    return {"has_skills": bool(levels), "recommendations": engine.recommend(db, levels, limit=20)}


@router.get("/skills")
def skill_catalog(q: str = "", category: str = "", user: User = Depends(get_current_user),
                  db: Session = Depends(get_db)):
    stmt = select(Skill).where(Skill.is_active.is_(True)).order_by(Skill.category, Skill.name)
    if q:
        stmt = stmt.where(Skill.name.ilike(f"%{q}%"))
    if category:
        stmt = stmt.where(Skill.category == category)
    return [engine.skill_dict(s) for s in db.scalars(stmt)]


@router.get("/roles")
def list_roles(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    roles = db.scalars(select(CareerRole).where(CareerRole.is_active.is_(True)).order_by(CareerRole.title))
    return [engine.role_dict(r) for r in roles]


@router.get("/recommendations")
def recommendations(limit: int = Query(5, ge=1, le=20), user: User = Depends(get_current_user),
                    db: Session = Depends(get_db)):
    """Career recommendation engine: ranks roles by importance-weighted skill match."""
    levels = engine.get_levels(db, user.id)
    engine.log(db, user.id, "view_recommendations")
    db.commit()
    return {"has_skills": bool(levels), "recommendations": engine.recommend(db, levels, limit)}


@router.get("/{role_id}")
def role_detail(role_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return engine.role_dict(get_or_404(db, CareerRole, role_id, "Role"))


@router.get("/{role_id}/gap")
def skill_gap(role_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Skill-gap analyzer: required vs current level for every skill of the role."""
    role = get_or_404(db, CareerRole, role_id, "Role")
    engine.log(db, user.id, "gap_analysis")
    db.commit()
    return engine.gap_analysis(role, engine.get_levels(db, user.id))


@router.post("/{role_id}/what-if")
def what_if(role_id: int, data: WhatIfIn, user: User = Depends(get_current_user),
            db: Session = Depends(get_db)):
    """'If I learn X and Y, how much closer am I to this role?'"""
    role = get_or_404(db, CareerRole, role_id, "Role")
    before = engine.get_levels(db, user.id)
    after = dict(before)
    for s in data.skills:
        after[s.skill_id] = max(after.get(s.skill_id, 0), s.level)
    b, a = engine.role_match(role, before), engine.role_match(role, after)
    return {"role": role.title, "before_percent": b, "after_percent": a, "improvement": round(a - b, 1)}


@router.get("/{role_id}/prep")
def role_prep(role_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Curated interview questions, portfolio project briefs, and resume tips for a target role."""
    role = get_or_404(db, CareerRole, role_id, "Role")
    levels = engine.get_levels(db, user.id)
    return build_prep_for_role(role, levels)