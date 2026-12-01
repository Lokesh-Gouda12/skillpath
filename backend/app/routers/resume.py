from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user, get_or_404
from ..models import Resume, Skill, User, UserSkill
from ..schemas import ResumeTextIn
from ..services.engine import log, user_skills_list
from ..services.skill_extractor import extract_skills, extract_text

router = APIRouter(prefix="/resume", tags=["2. Resume Intelligence"])


@router.post("/upload", status_code=201)
async def upload_resume(file: UploadFile = File(...), apply: bool = True,
                        user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Upload PDF/DOCX/TXT -> extract skills -> (optionally) add them to the student's profile.
    Resume-detected skills are saved as UNVERIFIED; a quiz is needed to verify them."""
    data = await file.read()
    if len(data) > settings.max_resume_mb * 1024 * 1024:
        raise HTTPException(413, f"File too large (max {settings.max_resume_mb} MB)")
    try:
        text = extract_text(file.filename or "", data)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception:
        raise HTTPException(400, "Could not read this file. Is it corrupted or password protected?")
    if len(text.strip()) < 30:
        raise HTTPException(400, "No readable text found (scanned image PDFs are not supported yet).")

    skills = db.scalars(select(Skill).where(Skill.is_active.is_(True))).all()
    found = extract_skills(text, skills)

    added = 0
    if apply:
        existing = {u.skill_id: u for u in db.scalars(select(UserSkill).where(UserSkill.user_id == user.id))}
        for f in found:
            row = existing.get(f["skill_id"])
            if row is None:
                db.add(UserSkill(user_id=user.id, skill_id=f["skill_id"],
                                 level=f["estimated_level"], source="resume"))
                added += 1
            # never downgrade or overwrite existing / verified skills

    resume = Resume(user_id=user.id, filename=file.filename or "resume", text=text[:50000], extracted=found)
    db.add(resume)
    log(db, user.id, "resume_upload")
    db.commit()
    return {"resume_id": resume.id, "skills_found": len(found), "new_skills_added": added,
            "extracted": found, "profile_skills": user_skills_list(db, user.id)}


@router.post("/scan-text", status_code=201)
def scan_resume_text(data: ResumeTextIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Paste plain-text resume or LinkedIn summary -> extract skills -> optionally apply to profile."""
    text = data.text.strip()
    skills = db.scalars(select(Skill).where(Skill.is_active.is_(True))).all()
    found = extract_skills(text, skills)

    added = 0
    if data.apply:
        existing = {u.skill_id: u for u in db.scalars(select(UserSkill).where(UserSkill.user_id == user.id))}
        for f in found:
            row = existing.get(f["skill_id"])
            if row is None:
                db.add(UserSkill(user_id=user.id, skill_id=f["skill_id"],
                                 level=f["estimated_level"], source="resume"))
                added += 1

    resume = Resume(user_id=user.id, filename=data.title.strip() or "Pasted Resume",
                    text=text[:50000], extracted=found)
    db.add(resume)
    log(db, user.id, "resume_upload")
    db.commit()
    return {"resume_id": resume.id, "skills_found": len(found), "new_skills_added": added,
            "extracted": found, "profile_skills": user_skills_list(db, user.id)}


@router.get("")
def my_resumes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Resume).where(Resume.user_id == user.id).order_by(Resume.uploaded_at.desc())).all()
    return [{"id": r.id, "filename": r.filename, "uploaded_at": r.uploaded_at,
             "skills_found": len(r.extracted)} for r in rows]


@router.get("/{resume_id}")
def resume_detail(resume_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = get_or_404(db, Resume, resume_id, "Resume")
    if r.user_id != user.id:
        raise HTTPException(404, "Resume not found")
    return {"id": r.id, "filename": r.filename, "uploaded_at": r.uploaded_at, "extracted": r.extracted}