from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


# ---------- Auth ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    full_name: str = Field(min_length=2, max_length=100)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class PasswordChangeIn(BaseModel):
    old_password: str
    new_password: str = Field(min_length=8, max_length=72)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    full_name: str
    role: str


# ---------- Profile ----------
class ProfileIn(BaseModel):
    education: Optional[str] = Field(None, max_length=100)
    college: Optional[str] = Field(None, max_length=150)
    branch: Optional[str] = Field(None, max_length=100)
    grad_year: Optional[int] = Field(None, ge=1990, le=2100)
    bio: Optional[str] = Field(None, max_length=1000)
    github_url: Optional[str] = Field(None, max_length=255)
    linkedin_url: Optional[str] = Field(None, max_length=255)
    target_role_id: Optional[int] = None


class UserSkillIn(BaseModel):
    skill_id: int
    level: int = Field(ge=1, le=3)


# ---------- Assessments ----------
class SubmitIn(BaseModel):
    answers: dict[str, int]  # {"question_id": chosen_option_index}


class FlagIn(BaseModel):
    content_type: Literal["question", "resource"]
    content_id: int
    reason: str = Field(min_length=5, max_length=500)


# ---------- Careers / roadmap ----------
class WhatIfSkill(BaseModel):
    skill_id: int
    level: int = Field(ge=1, le=3)


class WhatIfIn(BaseModel):
    skills: list[WhatIfSkill]


class ResumeTextIn(BaseModel):
    text: str = Field(min_length=30, max_length=50000)
    title: str = Field("Pasted Resume", max_length=120)
    apply: bool = True


class RoadmapStatusIn(BaseModel):
    status: Literal["todo", "in_progress", "done"]


class PassportVisibilityIn(BaseModel):
    public: bool


# ---------- Admin ----------
class SkillIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    category: str = "General"
    aliases: list[str] = []
    prerequisite_ids: list[int] = []
    is_active: bool = True


class SkillUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    category: Optional[str] = None
    aliases: Optional[list[str]] = None
    prerequisite_ids: Optional[list[int]] = None
    is_active: Optional[bool] = None


class RoleSkillIn(BaseModel):
    skill_id: int
    required_level: int = Field(2, ge=1, le=3)
    importance: int = Field(3, ge=1, le=5)


class RoleIn(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    description: str = ""
    demand_score: int = Field(50, ge=0, le=100)
    avg_salary_lpa: Optional[float] = None
    is_active: bool = True
    skills: list[RoleSkillIn] = []


class RoleUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=120)
    description: Optional[str] = None
    demand_score: Optional[int] = Field(None, ge=0, le=100)
    avg_salary_lpa: Optional[float] = None
    is_active: Optional[bool] = None
    skills: Optional[list[RoleSkillIn]] = None  # None = leave requirements unchanged


class QuestionIn(BaseModel):
    skill_id: int
    text: str = Field(min_length=5)
    options: list[str] = Field(min_length=2, max_length=6)
    correct_index: int = Field(ge=0)
    difficulty: int = Field(1, ge=1, le=3)
    explanation: str = ""
    is_active: bool = True

    @model_validator(mode="after")
    def check_index(self):
        if self.correct_index >= len(self.options):
            raise ValueError("correct_index must point to one of the options")
        return self


class QuestionUpdate(BaseModel):
    skill_id: Optional[int] = None
    text: Optional[str] = None
    options: Optional[list[str]] = None
    correct_index: Optional[int] = None
    difficulty: Optional[int] = Field(None, ge=1, le=3)
    explanation: Optional[str] = None
    is_active: Optional[bool] = None


class ResourceIn(BaseModel):
    skill_id: int
    title: str = Field(min_length=2, max_length=200)
    url: str = Field(min_length=5, max_length=500)
    type: Literal["course", "video", "article", "docs", "project"] = "course"
    level: int = Field(1, ge=1, le=3)
    duration_hours: float = Field(5, gt=0)
    is_free: bool = True
    is_active: bool = True


class ResourceUpdate(BaseModel):
    skill_id: Optional[int] = None
    title: Optional[str] = None
    url: Optional[str] = None
    type: Optional[Literal["course", "video", "article", "docs", "project"]] = None
    level: Optional[int] = Field(None, ge=1, le=3)
    duration_hours: Optional[float] = Field(None, gt=0)
    is_free: Optional[bool] = None
    is_active: Optional[bool] = None


class FlagReviewIn(BaseModel):
    action: Literal["dismiss", "remove_content"]
    note: Optional[str] = None