"""Core logic: matching, skill-gap analysis, roadmap generation, progress helpers."""
from datetime import timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..models import (Activity, CareerRole, Resource, RoadmapItem, Skill, UserSkill, now)

LEVELS = {0: "None", 1: "Beginner", 2: "Intermediate", 3: "Advanced"}
HOURS_PER_LEVEL = 12  # rough effort estimate per level gained


# ---------- helpers ----------
def log(db: Session, user_id: int, action: str):
    db.add(Activity(user_id=user_id, action=action))


def get_levels(db: Session, user_id: int) -> dict[int, int]:
    rows = db.scalars(select(UserSkill).where(UserSkill.user_id == user_id)).all()
    return {r.skill_id: r.level for r in rows}


def user_skills_list(db: Session, user_id: int) -> list[dict]:
    rows = db.scalars(select(UserSkill).where(UserSkill.user_id == user_id)).all()
    return [{
        "skill_id": r.skill_id, "name": r.skill.name, "category": r.skill.category,
        "level": r.level, "level_label": LEVELS[r.level], "source": r.source,
        "verified": r.verified, "score_pct": r.score_pct, "updated_at": r.updated_at,
    } for r in sorted(rows, key=lambda r: (-r.level, r.skill.name))]


def active_reqs(role: CareerRole):
    return [r for r in role.requirements if r.skill.is_active]


def role_dict(role: CareerRole) -> dict:
    return {
        "id": role.id, "title": role.title, "description": role.description,
        "demand_score": role.demand_score, "avg_salary_lpa": role.avg_salary_lpa,
        "is_active": role.is_active,
        "skills": [{"skill_id": r.skill_id, "skill": r.skill.name, "category": r.skill.category,
                    "required_level": r.required_level, "required_label": LEVELS[r.required_level],
                    "importance": r.importance} for r in role.requirements],
    }


def skill_dict(s: Skill) -> dict:
    return {"id": s.id, "name": s.name, "category": s.category, "aliases": s.aliases or [],
            "is_active": s.is_active,
            "prerequisites": [{"id": p.id, "name": p.name} for p in s.prerequisites]}


# ---------- matching ----------
def role_match(role: CareerRole, levels: dict[int, int]) -> float:
    """Importance-weighted % of the role's requirements the user already covers.
    A skill at half the required level gives half the credit."""
    reqs = active_reqs(role)
    total = sum(r.importance for r in reqs)
    if not total:
        return 0.0
    got = sum(r.importance * min(levels.get(r.skill_id, 0) / r.required_level, 1) for r in reqs)
    return round(100 * got / total, 1)


def recommend(db: Session, levels: dict[int, int], limit: int = 5) -> list[dict]:
    roles = db.scalars(select(CareerRole).where(CareerRole.is_active.is_(True))).all()
    out = []
    for role in roles:
        reqs = active_reqs(role)
        matched = [r.skill.name for r in reqs if levels.get(r.skill_id, 0) >= r.required_level]
        partial = [r.skill.name for r in reqs if 0 < levels.get(r.skill_id, 0) < r.required_level]
        missing = [r.skill.name for r in reqs if levels.get(r.skill_id, 0) == 0]
        score = role_match(role, levels)
        out.append({
            "role_id": role.id, "title": role.title, "description": role.description,
            "match_percent": score, "demand_score": role.demand_score,
            "avg_salary_lpa": role.avg_salary_lpa,
            "matched_skills": matched, "partial_skills": partial, "missing_skills": missing,
            # explainability: tell the student WHY this role was suggested
            "why": (f"You fully meet {len(matched)} of {len(reqs)} required skills"
                    f"{', and have a start on ' + str(len(partial)) + ' more' if partial else ''}. "
                    f"Market demand for this role is {role.demand_score}/100."),
        })
    out.sort(key=lambda x: (-x["match_percent"], -x["demand_score"]))
    return out[:limit]


# ---------- gap analysis ----------
def gap_analysis(role: CareerRole, levels: dict[int, int]) -> dict:
    items = []
    for r in active_reqs(role):
        cur = levels.get(r.skill_id, 0)
        gap = max(r.required_level - cur, 0)
        items.append({
            "skill_id": r.skill_id, "skill": r.skill.name, "category": r.skill.category,
            "required_level": r.required_level, "required_label": LEVELS[r.required_level],
            "current_level": cur, "current_label": LEVELS[cur], "gap": gap,
            "importance": r.importance,
            "status": "met" if gap == 0 else ("partial" if cur > 0 else "missing"),
            "priority": gap * r.importance,  # what to learn first
        })
    items.sort(key=lambda x: (-x["priority"], -x["importance"]))
    return {
        "role": {"id": role.id, "title": role.title},
        "match_percent": role_match(role, levels),
        "summary": {s: sum(1 for i in items if i["status"] == s) for s in ("met", "partial", "missing")},
        "items": items,
    }


# ---------- roadmap ----------
def plan_roadmap(role: CareerRole, levels: dict[int, int]) -> list[dict]:
    """Gap skills ordered by priority, with missing prerequisites pulled in BEFORE the skills that need them."""
    gaps = [r for r in active_reqs(role) if levels.get(r.skill_id, 0) < r.required_level]
    gaps.sort(key=lambda r: -((r.required_level - levels.get(r.skill_id, 0)) * r.importance))

    targets: dict[int, dict] = {}
    order: list[int] = []
    visiting: set[int] = set()

    def visit(skill: Skill, target_level: int, reason: str):
        if skill.id in targets:
            targets[skill.id]["target_level"] = max(targets[skill.id]["target_level"], target_level)
            if reason == "gap":
                targets[skill.id]["reason"] = "gap"
            return
        if skill.id in visiting:
            return
        visiting.add(skill.id)
        for p in skill.prerequisites:
            if p.is_active and levels.get(p.id, 0) < 1:
                visit(p, 1, "prerequisite")
        visiting.discard(skill.id)
        targets[skill.id] = {"skill": skill, "target_level": target_level, "reason": reason}
        order.append(skill.id)

    for r in gaps:
        visit(r.skill, r.required_level, "gap")
    return [targets[i] for i in order]


def generate_roadmap(db: Session, user_id: int, role: CareerRole, levels: dict[int, int]):
    plan = plan_roadmap(role, levels)
    old = {i.skill_id: i.status for i in db.scalars(
        select(RoadmapItem).where(RoadmapItem.user_id == user_id, RoadmapItem.role_id == role.id))}
    db.execute(delete(RoadmapItem).where(RoadmapItem.user_id == user_id, RoadmapItem.role_id == role.id))
    for pos, p in enumerate(plan, 1):
        sid = p["skill"].id
        status = old.get(sid, "todo")
        if levels.get(sid, 0) >= p["target_level"]:
            status = "done"
        db.add(RoadmapItem(user_id=user_id, role_id=role.id, skill_id=sid, position=pos,
                           target_level=p["target_level"], reason=p["reason"], status=status,
                           completed_at=now() if status == "done" else None))
    db.commit()


def roadmap_view(db: Session, user_id: int, role: CareerRole) -> dict:
    levels = get_levels(db, user_id)
    items = db.scalars(select(RoadmapItem).where(
        RoadmapItem.user_id == user_id, RoadmapItem.role_id == role.id
    ).order_by(RoadmapItem.position)).all()
    out, total_hours = [], 0.0
    for it in items:
        cur = levels.get(it.skill_id, 0)
        res = db.scalars(select(Resource).where(
            Resource.skill_id == it.skill_id, Resource.is_active.is_(True))).all()
        res.sort(key=lambda r: abs(r.level - it.target_level))
        hours = max(it.target_level - cur, 0) * HOURS_PER_LEVEL
        if it.status != "done":
            total_hours += hours
        out.append({
            "id": it.id, "position": it.position, "skill_id": it.skill_id, "skill": it.skill.name,
            "category": it.skill.category, "reason": it.reason, "status": it.status,
            "current_level": cur, "current_label": LEVELS[cur],
            "target_level": it.target_level, "target_label": LEVELS[it.target_level],
            "estimated_hours": hours,
            "resources": [{"id": r.id, "title": r.title, "url": r.url, "type": r.type,
                           "level": r.level, "duration_hours": r.duration_hours,
                           "is_free": r.is_free} for r in res[:3]],
        })
    done = sum(1 for i in out if i["status"] == "done")
    return {
        "role": {"id": role.id, "title": role.title},
        "match_percent": role_match(role, levels),
        "total_items": len(out), "completed_items": done,
        "completion_percent": round(100 * done / len(out), 1) if out else 0.0,
        "remaining_hours": round(total_hours, 1),
        "items": out,
    }


def sync_roadmap(db: Session, user_id: int, skill_id: int, level: int):
    """When a skill level goes up (e.g. after a quiz), auto-complete matching roadmap steps."""
    for it in db.scalars(select(RoadmapItem).where(
            RoadmapItem.user_id == user_id, RoadmapItem.skill_id == skill_id,
            RoadmapItem.status != "done")):
        if it.target_level <= level:
            it.status, it.completed_at = "done", now()


def streak_days(db: Session, user_id: int) -> int:
    days = {a.created_at.date() for a in db.scalars(
        select(Activity).where(Activity.user_id == user_id,
                               Activity.created_at >= now() - timedelta(days=400)))}
    d = now().date()
    if d not in days:
        d -= timedelta(days=1)  # streak is still alive until the day ends
    count = 0
    while d in days:
        count += 1
        d -= timedelta(days=1)
    return count