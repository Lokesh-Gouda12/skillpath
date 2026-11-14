import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (JSON, Boolean, Column, DateTime, Float, ForeignKey, Integer,
                        String, Table, Text, UniqueConstraint)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def now() -> datetime:
    """Naive UTC timestamp (works the same on SQLite and PostgreSQL)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ---------- Users ----------
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(20), default="student")  # student | admin
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    last_login: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    profile: Mapped[Optional["StudentProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan")


class StudentProfile(Base):
    __tablename__ = "student_profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    education: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    college: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    branch: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    grad_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    github_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    target_role_id: Mapped[Optional[int]] = mapped_column(ForeignKey("career_roles.id"), nullable=True)
    passport_slug: Mapped[str] = mapped_column(String(32), unique=True, default=lambda: uuid.uuid4().hex)
    passport_public: Mapped[bool] = mapped_column(Boolean, default=False)
    user: Mapped["User"] = relationship(back_populates="profile")
    target_role: Mapped[Optional["CareerRole"]] = relationship()


# ---------- Skills & careers ----------
skill_prereqs = Table(
    "skill_prereqs", Base.metadata,
    Column("skill_id", ForeignKey("skills.id"), primary_key=True),
    Column("prereq_id", ForeignKey("skills.id"), primary_key=True),
)


class Skill(Base):
    __tablename__ = "skills"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    category: Mapped[str] = mapped_column(String(60), default="General")
    aliases: Mapped[list] = mapped_column(JSON, default=list)  # used by resume extractor
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    prerequisites: Mapped[list["Skill"]] = relationship(
        "Skill", secondary=skill_prereqs,
        primaryjoin=lambda: Skill.id == skill_prereqs.c.skill_id,
        secondaryjoin=lambda: Skill.id == skill_prereqs.c.prereq_id)


class CareerRole(Base):
    __tablename__ = "career_roles"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    demand_score: Mapped[int] = mapped_column(Integer, default=50)  # 0-100 market demand
    avg_salary_lpa: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    requirements: Mapped[list["RoleSkill"]] = relationship(
        back_populates="role", cascade="all, delete-orphan")


class RoleSkill(Base):
    """Which skill a role needs, at what level (1-3) and how important it is (1-5)."""
    __tablename__ = "role_skills"
    __table_args__ = (UniqueConstraint("role_id", "skill_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id"))
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    required_level: Mapped[int] = mapped_column(Integer, default=2)
    importance: Mapped[int] = mapped_column(Integer, default=3)
    role: Mapped["CareerRole"] = relationship(back_populates="requirements")
    skill: Mapped["Skill"] = relationship()


class UserSkill(Base):
    __tablename__ = "user_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    level: Mapped[int] = mapped_column(Integer, default=1)  # 1 beginner, 2 intermediate, 3 advanced
    source: Mapped[str] = mapped_column(String(20), default="self")  # self | resume | assessment
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    score_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=now, onupdate=now)
    skill: Mapped["Skill"] = relationship()


class Resume(Base):
    __tablename__ = "resumes"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    filename: Mapped[str] = mapped_column(String(255))
    text: Mapped[str] = mapped_column(Text)
    extracted: Mapped[list] = mapped_column(JSON, default=list)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime, default=now)


# ---------- Assessments ----------
class Question(Base):
    __tablename__ = "questions"
    id: Mapped[int] = mapped_column(primary_key=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"), index=True)
    text: Mapped[str] = mapped_column(Text)
    options: Mapped[list] = mapped_column(JSON)
    correct_index: Mapped[int] = mapped_column(Integer)
    difficulty: Mapped[int] = mapped_column(Integer, default=1)  # 1 easy .. 3 hard
    explanation: Mapped[str] = mapped_column(Text, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    skill: Mapped["Skill"] = relationship()


class Attempt(Base):
    __tablename__ = "attempts"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    question_ids: Mapped[list] = mapped_column(JSON)
    answers: Mapped[dict] = mapped_column(JSON, default=dict)
    score_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    level_awarded: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    skill: Mapped["Skill"] = relationship()


# ---------- Learning ----------
class Resource(Base):
    __tablename__ = "resources"
    id: Mapped[int] = mapped_column(primary_key=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    url: Mapped[str] = mapped_column(String(500))
    type: Mapped[str] = mapped_column(String(30), default="course")  # course|video|article|docs|project
    level: Mapped[int] = mapped_column(Integer, default=1)
    duration_hours: Mapped[float] = mapped_column(Float, default=5)
    is_free: Mapped[bool] = mapped_column(Boolean, default=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class RoadmapItem(Base):
    __tablename__ = "roadmap_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id"))
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    position: Mapped[int] = mapped_column(Integer)
    target_level: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(20), default="gap")  # gap | prerequisite
    status: Mapped[str] = mapped_column(String(20), default="todo")  # todo | in_progress | done
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    skill: Mapped["Skill"] = relationship()


# ---------- Moderation & analytics ----------
class Flag(Base):
    __tablename__ = "flags"
    id: Mapped[int] = mapped_column(primary_key=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    content_type: Mapped[str] = mapped_column(String(20))  # question | resource
    content_id: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|dismissed|removed
    admin_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)


class Activity(Base):
    __tablename__ = "activity"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    action: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now, index=True)