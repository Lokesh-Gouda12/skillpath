from collections import Counter
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_or_404, require_admin
from ..models import (Activity, Attempt, CareerRole, Flag, Question, Resource, Resume, RoleSkill,
                      Skill, StudentProfile, User, now)
from ..schemas import (FlagReviewIn, QuestionIn, QuestionUpdate, ResourceIn, ResourceUpdate, RoleIn,
                       RoleUpdate, SkillIn, SkillUpdate)
from ..services.engine import role_dict, skill_dict

router = APIRouter(prefix="/admin", tags=["8. Admin Panel"], dependencies=[Depends(require_admin)])


# ============ Skills ============
def _creates_cycle(db: Session, skill_id: int, prereq_ids: list[int]) -> bool:
    stack, seen = list(prereq_ids), set()
    while stack:
        cur = stack.pop()
        if cur == skill_id:
            return True
        if cur in seen:
            continue
        seen.add(cur)
        s = db.get(Skill, cur)
        if s:
            stack.extend(p.id for p in s.prerequisites)
    return False


def _set_prereqs(db: Session, skill: Skill, ids: list[int]):
    ids = list(dict.fromkeys(ids))
    if skill.id in ids or _creates_cycle(db, skill.id, ids):
        raise HTTPException(400, "Prerequisites cannot form a loop")
    prereqs = [get_or_404(db, Skill, i, f"Prerequisite skill {i}") for i in ids]
    skill.prerequisites = prereqs


def _clean_aliases(aliases: list[str]) -> list[str]:
    return [a.strip() for a in aliases if a and a.strip()]


@router.get("/skills")
def list_skills(db: Session = Depends(get_db)):
    return [skill_dict(s) for s in db.scalars(select(Skill).order_by(Skill.category, Skill.name))]


@router.post("/skills", status_code=201)
def create_skill(data: SkillIn, db: Session = Depends(get_db)):
    if db.scalar(select(Skill).where(func.lower(Skill.name) == data.name.lower())):
        raise HTTPException(409, "A skill with this name already exists")
    skill = Skill(name=data.name.strip(), category=data.category, aliases=_clean_aliases(data.aliases),
                  is_active=data.is_active)
    db.add(skill)
    db.flush()
    _set_prereqs(db, skill, data.prerequisite_ids)
    db.commit()
    return skill_dict(skill)


@router.put("/skills/{skill_id}")
def update_skill(skill_id: int, data: SkillUpdate, db: Session = Depends(get_db)):
    skill = get_or_404(db, Skill, skill_id, "Skill")
    ch = data.model_dump(exclude_unset=True)
    if "name" in ch:
        dup = db.scalar(select(Skill).where(func.lower(Skill.name) == ch["name"].lower(), Skill.id != skill_id))
        if dup:
            raise HTTPException(409, "A skill with this name already exists")
        skill.name = ch["name"].strip()
    if "category" in ch:
        skill.category = ch["category"]
    if "aliases" in ch:
        skill.aliases = _clean_aliases(ch["aliases"])
    if "is_active" in ch:
        skill.is_active = ch["is_active"]
    if "prerequisite_ids" in ch:
        _set_prereqs(db, skill, ch["prerequisite_ids"])
    db.commit()
    return skill_dict(skill)


@router.delete("/skills/{skill_id}")
def deactivate_skill(skill_id: int, db: Session = Depends(get_db)):
    """Soft delete: students' history stays intact, the skill just disappears from the platform."""
    get_or_404(db, Skill, skill_id, "Skill").is_active = False
    db.commit()
    return {"message": "Skill deactivated"}


# ============ Career roles & proficiency requirements ============
def _set_role_skills(db: Session, role: CareerRole, items):
    seen = set()
    for it in items:
        get_or_404(db, Skill, it.skill_id, f"Skill {it.skill_id}")
        if it.skill_id in seen:
            raise HTTPException(400, "Same skill listed twice in a role")
        seen.add(it.skill_id)
    role.requirements.clear()
    db.flush()
    for it in items:
        role.requirements.append(RoleSkill(skill_id=it.skill_id, required_level=it.required_level,
                                           importance=it.importance))


@router.get("/roles")
def list_roles(db: Session = Depends(get_db)):
    return [role_dict(r) for r in db.scalars(select(CareerRole).order_by(CareerRole.title))]


@router.post("/roles", status_code=201)
def create_role(data: RoleIn, db: Session = Depends(get_db)):
    if db.scalar(select(CareerRole).where(func.lower(CareerRole.title) == data.title.lower())):
        raise HTTPException(409, "A role with this title already exists")
    role = CareerRole(title=data.title.strip(), description=data.description, demand_score=data.demand_score,
                      avg_salary_lpa=data.avg_salary_lpa, is_active=data.is_active)
    db.add(role)
    db.flush()
    _set_role_skills(db, role, data.skills)
    db.commit()
    return role_dict(role)


@router.put("/roles/{role_id}")
def update_role(role_id: int, data: RoleUpdate, db: Session = Depends(get_db)):
    role = get_or_404(db, CareerRole, role_id, "Role")
    ch = data.model_dump(exclude_unset=True, exclude={"skills"})
    for k, v in ch.items():
        setattr(role, k, v)
    if data.skills is not None:
        _set_role_skills(db, role, data.skills)
    db.commit()
    return role_dict(role)


@router.delete("/roles/{role_id}")
def deactivate_role(role_id: int, db: Session = Depends(get_db)):
    get_or_404(db, CareerRole, role_id, "Role").is_active = False
    db.commit()
    return {"message": "Role deactivated"}


# ============ Assessment questions ============
def _question_dict(q: Question) -> dict:
    return {"id": q.id, "skill_id": q.skill_id, "skill": q.skill.name, "text": q.text, "options": q.options,
            "correct_index": q.correct_index, "difficulty": q.difficulty, "explanation": q.explanation,
            "is_active": q.is_active}


@router.get("/questions")
def list_questions(skill_id: int | None = None, active: bool | None = None, db: Session = Depends(get_db)):
    stmt = select(Question).order_by(Question.skill_id, Question.id)
    if skill_id:
        stmt = stmt.where(Question.skill_id == skill_id)
    if active is not None:
        stmt = stmt.where(Question.is_active.is_(active))
    return [_question_dict(q) for q in db.scalars(stmt)]


@router.post("/questions", status_code=201)
def create_question(data: QuestionIn, db: Session = Depends(get_db)):
    get_or_404(db, Skill, data.skill_id, "Skill")
    q = Question(**data.model_dump())
    db.add(q)
    db.commit()
    return _question_dict(q)


@router.post("/questions/bulk", status_code=201)
def bulk_questions(data: list[QuestionIn], db: Session = Depends(get_db)):
    """Paste many questions at once (JSON array)."""
    for d in data:
        get_or_404(db, Skill, d.skill_id, f"Skill {d.skill_id}")
    rows = [Question(**d.model_dump()) for d in data]
    db.add_all(rows)
    db.commit()
    return {"created": len(rows)}


@router.put("/questions/{qid}")
def update_question(qid: int, data: QuestionUpdate, db: Session = Depends(get_db)):
    q = get_or_404(db, Question, qid, "Question")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(q, k, v)
    if not 0 <= q.correct_index < len(q.options):
        raise HTTPException(400, "correct_index must point to one of the options")
    db.commit()
    return _question_dict(q)


@router.delete("/questions/{qid}")
def deactivate_question(qid: int, db: Session = Depends(get_db)):
    get_or_404(db, Question, qid, "Question").is_active = False
    db.commit()
    return {"message": "Question deactivated"}


# ============ Learning resources ============
def _resource_dict(r: Resource, db: Session) -> dict:
    skill = db.get(Skill, r.skill_id)
    return {"id": r.id, "skill_id": r.skill_id, "skill": skill.name if skill else None, "title": r.title,
            "url": r.url, "type": r.type, "level": r.level, "duration_hours": r.duration_hours,
            "is_free": r.is_free, "is_active": r.is_active}


@router.get("/resources")
def list_resources(skill_id: int | None = None, db: Session = Depends(get_db)):
    stmt = select(Resource).order_by(Resource.skill_id, Resource.level)
    if skill_id:
        stmt = stmt.where(Resource.skill_id == skill_id)
    return [_resource_dict(r, db) for r in db.scalars(stmt)]


@router.post("/resources", status_code=201)
def create_resource(data: ResourceIn, db: Session = Depends(get_db)):
    get_or_404(db, Skill, data.skill_id, "Skill")
    r = Resource(**data.model_dump())
    db.add(r)
    db.commit()
    return _resource_dict(r, db)


@router.put("/resources/{rid}")
def update_resource(rid: int, data: ResourceUpdate, db: Session = Depends(get_db)):
    r = get_or_404(db, Resource, rid, "Resource")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(r, k, v)
    db.commit()
    return _resource_dict(r, db)


@router.delete("/resources/{rid}")
def deactivate_resource(rid: int, db: Session = Depends(get_db)):
    get_or_404(db, Resource, rid, "Resource").is_active = False
    db.commit()
    return {"message": "Resource deactivated"}


# ============ Platform usage ============
@router.get("/stats")
def platform_stats(db: Session = Depends(get_db)):
    week, two_weeks = now() - timedelta(days=7), now() - timedelta(days=14)
    count = lambda stmt: db.scalar(stmt) or 0  # noqa: E731
    students = User.role == "student"

    top_roles = db.execute(
        select(CareerRole.title, func.count(StudentProfile.id).label("n"))
        .join(StudentProfile, StudentProfile.target_role_id == CareerRole.id)
        .group_by(CareerRole.id).order_by(desc("n")).limit(5)).all()
    top_quizzes = db.execute(
        select(Skill.name, func.count(Attempt.id).label("n"), func.avg(Attempt.score_pct))
        .join(Attempt, Attempt.skill_id == Skill.id).where(Attempt.submitted_at.is_not(None))
        .group_by(Skill.id).order_by(desc("n")).limit(5)).all()
    by_day = Counter(a.created_at.date().isoformat() for a in db.scalars(
        select(Activity).where(Activity.created_at >= two_weeks)))

    return {
        "users": {"total_students": count(select(func.count(User.id)).where(students)),
                  "new_last_7_days": count(select(func.count(User.id)).where(students, User.created_at >= week)),
                  "active_last_7_days": count(select(func.count(func.distinct(Activity.user_id)))
                                              .where(Activity.created_at >= week))},
        "content": {"skills": count(select(func.count(Skill.id)).where(Skill.is_active.is_(True))),
                    "roles": count(select(func.count(CareerRole.id)).where(CareerRole.is_active.is_(True))),
                    "questions": count(select(func.count(Question.id)).where(Question.is_active.is_(True))),
                    "resources": count(select(func.count(Resource.id)).where(Resource.is_active.is_(True)))},
        "usage": {"resumes_uploaded": count(select(func.count(Resume.id))),
                  "quizzes_completed": count(select(func.count(Attempt.id)).where(Attempt.submitted_at.is_not(None))),
                  "average_quiz_score": round(count(select(func.avg(Attempt.score_pct))
                                                    .where(Attempt.submitted_at.is_not(None))), 1)},
        "moderation": {"pending_flags": count(select(func.count(Flag.id)).where(Flag.status == "pending"))},
        "top_target_roles": [{"role": t, "students": n} for t, n in top_roles],
        "most_taken_quizzes": [{"skill": s, "attempts": n, "avg_score": round(a or 0, 1)} for s, n, a in top_quizzes],
        "activity_last_14_days": [{"date": d, "events": by_day[d]} for d in sorted(by_day)],
    }


@router.get("/users")
def list_users(db: Session = Depends(get_db)):
    return [{"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role, "is_active": u.is_active,
             "created_at": u.created_at, "last_login": u.last_login}
            for u in db.scalars(select(User).order_by(User.created_at.desc()).limit(200))]


@router.patch("/users/{uid}/active")
def toggle_user(uid: int, active: bool, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = get_or_404(db, User, uid, "User")
    if user.id == admin.id:
        raise HTTPException(400, "You cannot disable your own account")
    user.is_active = active
    db.commit()
    return {"id": user.id, "is_active": user.is_active}


# ============ Flagged content review ============
@router.get("/flags")
def list_flags(status: str = "pending", db: Session = Depends(get_db)):
    out = []
    for f in db.scalars(select(Flag).where(Flag.status == status).order_by(Flag.created_at)):
        model = Question if f.content_type == "question" else Resource
        obj = db.get(model, f.content_id)
        preview = None if not obj else (obj.text if f.content_type == "question" else f"{obj.title} ({obj.url})")
        reporter = db.get(User, f.reporter_id)
        out.append({"id": f.id, "content_type": f.content_type, "content_id": f.content_id,
                    "content_preview": preview, "reason": f.reason, "status": f.status,
                    "reported_by": reporter.email if reporter else None, "created_at": f.created_at})
    return out


@router.patch("/flags/{fid}")
def review_flag(fid: int, data: FlagReviewIn, db: Session = Depends(get_db)):
    flag = get_or_404(db, Flag, fid, "Flag")
    if flag.status != "pending":
        raise HTTPException(400, "Flag already reviewed")
    new_status = "dismissed" if data.action == "dismiss" else "removed"
    if data.action == "remove_content":
        obj = db.get(Question if flag.content_type == "question" else Resource, flag.content_id)
        if obj:
            obj.is_active = False
    # resolve every other pending flag on the same content in one go
    for f in db.scalars(select(Flag).where(Flag.content_type == flag.content_type,
                                           Flag.content_id == flag.content_id, Flag.status == "pending")):
        f.status, f.admin_note, f.reviewed_at = new_status, data.note, now()
    db.commit()
    return {"id": fid, "status": new_status}