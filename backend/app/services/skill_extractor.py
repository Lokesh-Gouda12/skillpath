"""Resume intelligence: read a PDF/DOCX/TXT and detect which known skills it mentions.

Approach (simple, explainable, no heavy ML needed):
  1. Pull plain text out of the file.
  2. For every skill in the taxonomy, search for its name + aliases with a
     boundary-aware regex (so 'C++', 'Node.js', 'C#' work and 'java' does not match 'javascript').
  3. More mentions => higher estimated level (still marked unverified until the user takes a quiz).
"""
import io
import re

from ..models import Skill


def extract_text(filename: str, data: bytes) -> str:
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if ext == "pdf":
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(data))
        return "\n".join((page.extract_text() or "") for page in reader.pages)
    if ext == "docx":
        import docx
        doc = docx.Document(io.BytesIO(data))
        parts = [p.text for p in doc.paragraphs]
        for table in doc.tables:
            for row in table.rows:
                parts.extend(cell.text for cell in row.cells)
        return "\n".join(parts)
    if ext == "txt":
        return data.decode("utf-8", errors="ignore")
    raise ValueError("Unsupported file type. Upload a PDF, DOCX or TXT file.")


def _pattern(term: str) -> re.Pattern:
    return re.compile(r"(?<![A-Za-z0-9+#])" + re.escape(term.strip()) + r"(?![A-Za-z0-9+#])", re.I)


def extract_skills(text: str, skills: list[Skill]) -> list[dict]:
    found = []
    for skill in skills:
        terms = [skill.name] + list(skill.aliases or [])
        mentions = sum(len(_pattern(t).findall(text)) for t in terms if t.strip())
        if mentions:
            found.append({
                "skill_id": skill.id,
                "skill": skill.name,
                "category": skill.category,
                "mentions": mentions,
                "estimated_level": 2 if mentions >= 3 else 1,
            })
    return sorted(found, key=lambda x: -x["mentions"])