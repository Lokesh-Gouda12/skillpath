import random

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_or_404
from ..models import Attempt, Question, Skill, User, UserSkill, now
from ..schemas import SubmitIn
from ..services.engine import LEVELS, log, sync_roadmap

router = APIRouter(prefix="/assessments", tags=["3. Skill Assessment"])
QUESTIONS_PER_QUIZ = 10
MIN_QUESTIONS = 3


def _level_from_score(pct: float) -> int:
    return 3 if pct >= 85 else 2 if pct >= 65 else 1 if pct >= 40 else 0


@router.get("/skills")
def available_quizzes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Skills that have enough questions for a quiz, with the student's best result."""
    counts = dict(db.execute(select(Question.skill_id, func.count(Question.id))
                             .where(Question.is_active.is_(True)).group_by(Question.skill_id)).all())
    best = dict(db.execute(select(Attempt.skill_id, func.max(Attempt.score_pct)).where(
        Attempt.user_id == user.id, Attempt.submitted_at.is_not(None)).group_by(Attempt.skill_id)).all())
    out = []
    for s in db.scalars(select(Skill).where(Skill.is_active.is_(True)).order_by(Skill.category, Skill.name)):
        n = counts.get(s.id, 0)
        if n >= MIN_QUESTIONS:
            out.append({"skill_id": s.id, "skill": s.name, "category": s.category,
                        "question_count": n, "best_score": best.get(s.id)})
    return out


@router.post("/{skill_id}/start")
def start_quiz(skill_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    skill = get_or_404(db, Skill, skill_id, "Skill")
    qs = db.scalars(select(Question).where(Question.skill_id == skill_id, Question.is_active.is_(True))).all()
    if len(qs) < MIN_QUESTIONS:
        raise HTTPException(400, "Not enough questions for this skill yet")
    picked = random.sample(qs, min(QUESTIONS_PER_QUIZ, len(qs)))
    attempt = Attempt(user_id=user.id, skill_id=skill_id, question_ids=[q.id for q in picked])
    db.add(attempt)
    log(db, user.id, "quiz_start")
    db.commit()
    return {"attempt_id": attempt.id, "skill": skill.name, "total_questions": len(picked),
            # correct answers are NEVER sent before submission
            "questions": [{"id": q.id, "text": q.text, "options": q.options, "difficulty": q.difficulty}
                          for q in picked]}


@router.post("/attempts/{attempt_id}/submit")
def submit_quiz(attempt_id: int, data: SubmitIn, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    attempt = get_or_404(db, Attempt, attempt_id, "Attempt")
    if attempt.user_id != user.id:
        raise HTTPException(404, "Attempt not found")
    if attempt.submitted_at:
        raise HTTPException(400, "This attempt was already submitted")

    questions = db.scalars(select(Question).where(Question.id.in_(attempt.question_ids))).all()
    earned = total = 0
    hard_correct = hard_total = 0
    review = []
    for q in questions:
        chosen = data.answers.get(str(q.id))
        ok = chosen == q.correct_index
        total += q.difficulty
        earned += q.difficulty if ok else 0
        if q.difficulty == 3:
            hard_total += 1
            hard_correct += 1 if ok else 0
        review.append({"question_id": q.id, "text": q.text, "options": q.options, "your_answer": chosen,
                       "correct_index": q.correct_index, "is_correct": ok, "explanation": q.explanation})

    pct = round(100 * earned / total, 1) if total else 0.0
    level = _level_from_score(pct)
    if level == 3 and hard_total and hard_correct == 0:
        level = 2  # 'Advanced' requires getting at least one hard question right

    attempt.answers, attempt.score_pct = data.answers, pct
    attempt.level_awarded, attempt.submitted_at = level, now()

    if level >= 1:  # passing a quiz verifies the skill and replaces self-claimed levels
        row = db.scalar(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.skill_id == attempt.skill_id))
        if row:
            row.level, row.source, row.verified, row.score_pct = level, "assessment", True, pct
        else:
            db.add(UserSkill(user_id=user.id, skill_id=attempt.skill_id, level=level,
                             source="assessment", verified=True, score_pct=pct))
        sync_roadmap(db, user.id, attempt.skill_id, level)
    log(db, user.id, "quiz_submit")
    db.commit()

    return {"attempt_id": attempt.id, "skill": attempt.skill.name, "score_percent": pct,
            "level_awarded": level, "level_label": LEVELS[level],
            "verified": level >= 1,
            "message": ("Skill verified!" if level >= 1 else "Not enough to verify yet - review and retry."),
            "review": review}


@router.get("/history")
def history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Attempt).where(Attempt.user_id == user.id, Attempt.submitted_at.is_not(None))
                      .order_by(Attempt.submitted_at.desc())).all()
    return [{"attempt_id": a.id, "skill": a.skill.name, "score_percent": a.score_pct,
             "level_label": LEVELS[a.level_awarded or 0], "submitted_at": a.submitted_at} for a in rows]