from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_or_404
from ..models import CareerRole, RoadmapItem, User, now
from ..schemas import RoadmapStatusIn
from ..services import engine

router = APIRouter(prefix="/roadmap", tags=["6. Personalized Roadmap"])


@router.post("/{role_id}/generate")
def generate(role_id: int, set_as_target: bool = True, user: User = Depends(get_current_user),
             db: Session = Depends(get_db)):
    """Build (or rebuild) a step-by-step learning path for a role. Progress on existing steps is kept."""
    role = get_or_404(db, CareerRole, role_id, "Role")
    if not role.is_active:
        raise HTTPException(400, "This role is not available")
    engine.generate_roadmap(db, user.id, role, engine.get_levels(db, user.id))
    if set_as_target and user.profile:
        user.profile.target_role_id = role.id
    engine.log(db, user.id, "generate_roadmap")
    db.commit()
    return engine.roadmap_view(db, user.id, role)


@router.get("")
def current_roadmap(role_id: int | None = None, user: User = Depends(get_current_user),
                    db: Session = Depends(get_db)):
    rid = role_id or (user.profile.target_role_id if user.profile else None)
    if not rid:
        raise HTTPException(404, "No target role selected yet")
    return engine.roadmap_view(db, user.id, get_or_404(db, CareerRole, rid, "Role"))


@router.patch("/items/{item_id}")
def update_item(item_id: int, data: RoadmapStatusIn, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    item = get_or_404(db, RoadmapItem, item_id, "Roadmap item")
    if item.user_id != user.id:
        raise HTTPException(404, "Roadmap item not found")
    item.status = data.status
    item.completed_at = now() if data.status == "done" else None
    engine.log(db, user.id, f"roadmap_{data.status}")
    db.commit()
    return engine.roadmap_view(db, user.id, get_or_404(db, CareerRole, item.role_id, "Role"))