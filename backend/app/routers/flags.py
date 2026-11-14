from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Flag, Question, Resource, User
from ..schemas import FlagIn
from ..services.engine import log

router = APIRouter(prefix="/flags", tags=["Report content"])


@router.post("", status_code=201)
def report_content(data: FlagIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Students report a wrong question or a broken/inappropriate resource for admin review."""
    model = Question if data.content_type == "question" else Resource
    if not db.get(model, data.content_id):
        raise HTTPException(404, "Content not found")
    flag = Flag(reporter_id=user.id, content_type=data.content_type,
                content_id=data.content_id, reason=data.reason)
    db.add(flag)
    log(db, user.id, "flag_content")
    db.commit()
    return {"id": flag.id, "status": flag.status, "message": "Thanks, an admin will review this."}