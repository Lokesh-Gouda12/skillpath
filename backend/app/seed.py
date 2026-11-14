"""Starter data so the platform works on first run. Admin can edit everything from the admin panel."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import CareerRole, Question, Resource, RoleSkill, Skill, StudentProfile, User
from .security import hash_password

# name: (category, aliases, prerequisites)
SKILLS = {
    "Python": ("Programming", ["py", "python3"], []),
    "Java": ("Programming", ["core java"], []),
    "JavaScript": ("Programming", ["js", "es6", "ecmascript"], []),
    "TypeScript": ("Programming", ["ts"], ["JavaScript"]),
    "Data Structures & Algorithms": ("Computer Science", ["dsa", "data structures", "algorithms"], []),
    "SQL": ("Databases", ["mysql", "sqlite", "t-sql"], []),
    "PostgreSQL": ("Databases", ["postgres"], ["SQL"]),
    "MongoDB": ("Databases", ["mongo", "nosql"], []),
    "HTML": ("Web", ["html5"], []),
    "CSS": ("Web", ["css3", "tailwind", "bootstrap"], ["HTML"]),
    "React": ("Web", ["react.js", "reactjs"], ["JavaScript", "HTML", "CSS"]),
    "Node.js": ("Web", ["node", "nodejs", "express"], ["JavaScript"]),
    "REST APIs": ("Web", ["rest api", "restful", "api development"], []),
    "Django": ("Web", ["flask", "fastapi"], ["Python"]),
    "Git": ("Tools", ["github", "gitlab", "version control"], []),
    "Linux": ("Tools", ["ubuntu", "bash", "shell scripting"], []),
    "Excel": ("Data", ["microsoft excel", "spreadsheets", "advanced excel"], []),
    "Statistics": ("Data", ["statistical analysis", "probability"], []),
    "Pandas": ("Data", [], ["Python"]),
    "NumPy": ("Data", [], ["Python"]),
    "Data Visualization": ("Data", ["matplotlib", "seaborn", "tableau", "data visualisation"], ["Pandas"]),
    "Power BI": ("Data", ["powerbi", "dax"], ["Excel"]),
    "Machine Learning": ("AI / ML", ["ml", "scikit-learn", "sklearn"], ["Python", "Statistics"]),
    "Deep Learning": ("AI / ML", ["neural networks", "tensorflow", "pytorch", "keras"], ["Machine Learning"]),
    "Docker": ("DevOps", ["containers", "containerization"], ["Linux"]),
    "Kubernetes": ("DevOps", ["k8s"], ["Docker"]),
    "CI/CD": ("DevOps", ["jenkins", "github actions", "continuous integration"], ["Git"]),
    "AWS": ("Cloud", ["amazon web services", "ec2", "s3"], ["Linux"]),
    "Communication": ("Soft Skills", ["presentation skills", "public speaking"], []),
    "Problem Solving": ("Soft Skills", ["analytical thinking", "critical thinking"], []),
}

# role: (description, demand, salary LPA, [(skill, required level 1-3, importance 1-5)])
ROLES = {
    "Data Analyst": ("Turn raw data into insights and dashboards that drive business decisions.", 85, 6.5,
                     [("SQL", 3, 5), ("Excel", 3, 4), ("Python", 2, 4), ("Pandas", 2, 4), ("Statistics", 2, 4),
                      ("Data Visualization", 2, 4), ("Power BI", 2, 3), ("Communication", 2, 3)]),
    "Backend Developer": ("Build servers, APIs and databases that power applications.", 88, 8.0,
                          [("Python", 3, 5), ("REST APIs", 3, 5), ("SQL", 2, 4), ("Git", 2, 4), ("PostgreSQL", 2, 3),
                           ("Docker", 2, 3), ("Data Structures & Algorithms", 2, 3), ("Linux", 2, 2), ("Django", 2, 3)]),
    "Frontend Developer": ("Create fast, beautiful and accessible user interfaces.", 82, 7.0,
                           [("HTML", 3, 5), ("CSS", 3, 5), ("JavaScript", 3, 5), ("React", 3, 5),
                            ("TypeScript", 2, 3), ("Git", 2, 3), ("REST APIs", 2, 3)]),
    "Full Stack Developer": ("Own features end to end, from database to user interface.", 90, 9.0,
                             [("JavaScript", 3, 5), ("React", 2, 4), ("Node.js", 2, 4), ("SQL", 2, 3), ("MongoDB", 2, 3),
                              ("REST APIs", 2, 4), ("Git", 2, 3), ("HTML", 2, 3), ("CSS", 2, 3)]),
    "Machine Learning Engineer": ("Design, train and deploy machine learning models.", 92, 11.0,
                                  [("Python", 3, 5), ("Machine Learning", 3, 5), ("Statistics", 3, 4), ("Pandas", 2, 4),
                                   ("NumPy", 2, 3), ("Deep Learning", 2, 4), ("SQL", 2, 3),
                                   ("Data Structures & Algorithms", 2, 2), ("Git", 2, 2)]),
    "DevOps Engineer": ("Automate building, testing, deploying and running software at scale.", 86, 10.0,
                        [("Linux", 3, 5), ("Docker", 3, 5), ("CI/CD", 3, 5), ("Git", 2, 4), ("Kubernetes", 2, 4),
                         ("AWS", 2, 4), ("Python", 2, 3)]),
}

# skill: [(text, options, correct_index, difficulty, explanation)]
QUESTIONS = {
    "Python": [
        ("What is the output type of print(type([]))?", ["<class 'list'>", "<class 'tuple'>", "<class 'array'>", "<class 'dict'>"], 0, 1, "[] creates a list."),
        ("Which keyword defines a function in Python?", ["func", "define", "def", "function"], 2, 1, "Functions start with def."),
        ("What does len({'a': 1, 'b': 2}) return?", ["1", "2", "3", "Error"], 1, 1, "A dict with two keys has length 2."),
        ("Which of these data types is immutable?", ["list", "dict", "set", "tuple"], 3, 2, "Tuples cannot be changed after creation."),
        ("What does [x*x for x in range(4)] produce?", ["[0, 1, 4, 9]", "[1, 4, 9, 16]", "[0, 1, 2, 3]", "[0, 2, 4, 6]"], 0, 2, "range(4) is 0..3, each squared."),
        ("What does a decorator such as @my_decorator do?", ["Wraps a function to extend its behaviour", "Declares a private variable", "Imports a module", "Creates a class"], 0, 3, "Decorators take a function and return an enhanced function."),
    ],
    "SQL": [
        ("Which clause filters rows AFTER aggregation with GROUP BY?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, 2, "HAVING filters groups; WHERE filters rows before grouping."),
        ("Which statement is used to read data from a table?", ["SELECT", "INSERT", "UPDATE", "FETCHROW"], 0, 1, "SELECT retrieves rows."),
        ("Which JOIN returns all rows from the left table plus matching rows from the right?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"], 1, 2, "LEFT JOIN keeps every left row."),
        ("What does a PRIMARY KEY guarantee?", ["Unique, non-null identification of each row", "Faster inserts only", "Encrypted data", "Allowed duplicates"], 0, 2, "Primary keys uniquely identify rows."),
        ("Which function counts the number of rows?", ["SUM(*)", "COUNT(*)", "TOTAL(*)", "ROWS(*)"], 1, 1, "COUNT(*) counts rows."),
    ],
    "JavaScript": [
        ("Which keyword declares a block-scoped variable that can be reassigned?", ["var", "let", "const", "static"], 1, 1, "let is block scoped and reassignable."),
        ("What does typeof null return?", ["'null'", "'undefined'", "'object'", "'number'"], 2, 2, "A long-standing quirk of JavaScript."),
        ("Which array method returns a NEW array by transforming every element?", ["forEach", "map", "push", "splice"], 1, 1, "map returns a new array."),
        ("What does === check?", ["Value only", "Value and type", "Reference only", "Type only"], 1, 1, "Strict equality checks both."),
        ("What is a Promise?", ["An object representing the eventual result of an async operation", "A loop type", "A CSS feature", "A kind of variable scope"], 0, 3, "Promises model async completion or failure."),
    ],
    "HTML": [
        ("Which tag defines the largest heading?", ["<h6>", "<head>", "<h1>", "<header>"], 2, 1, "h1 is the top-level heading."),
        ("Which attribute provides alternative text for an image?", ["title", "alt", "src", "name"], 1, 1, "alt helps accessibility and SEO."),
        ("Which element is the semantic container for navigation links?", ["<div>", "<nav>", "<section>", "<span>"], 1, 2, "<nav> describes navigation."),
    ],
    "CSS": [
        ("Which property changes the text colour?", ["font-color", "text-color", "color", "foreground"], 2, 1, "color sets text colour."),
        ("Which declaration turns an element into a flex container?", ["display: flex", "flex: container", "position: flex", "layout: flex"], 0, 1, "display: flex enables flexbox."),
        ("Which unit is relative to the root element's font size?", ["em", "rem", "px", "vh"], 1, 2, "rem = root em."),
    ],
    "Git": [
        ("Which command records staged changes as a commit?", ["git push", "git commit", "git add", "git pull"], 1, 1, "git commit saves a snapshot."),
        ("Which command downloads a copy of a remote repository?", ["git clone", "git fork", "git init", "git fetch-all"], 0, 1, "git clone copies a repo."),
        ("What does git stash do?", ["Temporarily shelves uncommitted changes", "Deletes the repository", "Creates a new remote", "Pushes to main"], 0, 2, "Stash saves work in progress."),
        ("Which command merges another branch into the current one?", ["git join", "git merge", "git combine", "git attach"], 1, 1, "git merge integrates branches."),
    ],
}

RESOURCES = [  # (skill, title, url, type, level, hours)
    ("Python", "Official Python Tutorial", "https://docs.python.org/3/tutorial/", "docs", 1, 10),
    ("Python", "freeCodeCamp - Scientific Computing with Python", "https://www.freecodecamp.org/learn/scientific-computing-with-python/", "course", 2, 30),
    ("SQL", "SQLBolt - Learn SQL with interactive lessons", "https://sqlbolt.com/", "course", 1, 6),
    ("PostgreSQL", "PostgreSQL Tutorial", "https://www.postgresqltutorial.com/", "article", 2, 12),
    ("JavaScript", "MDN - JavaScript Guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", "docs", 1, 20),
    ("HTML", "MDN - Learn HTML", "https://developer.mozilla.org/en-US/docs/Learn/HTML", "course", 1, 10),
    ("CSS", "MDN - Learn CSS", "https://developer.mozilla.org/en-US/docs/Learn/CSS", "course", 1, 12),
    ("React", "React - Official Learn Guide", "https://react.dev/learn", "docs", 1, 15),
    ("Git", "Pro Git Book", "https://git-scm.com/book/en/v2", "docs", 1, 8),
    ("Pandas", "Pandas - Getting Started", "https://pandas.pydata.org/docs/getting_started/index.html", "docs", 1, 8),
    ("Machine Learning", "scikit-learn Tutorials", "https://scikit-learn.org/stable/tutorial/index.html", "docs", 2, 20),
    ("Docker", "Docker - Get Started", "https://docs.docker.com/get-started/", "docs", 1, 6),
    ("Kubernetes", "Kubernetes Tutorials", "https://kubernetes.io/docs/tutorials/", "docs", 2, 15),
    ("Django", "FastAPI Tutorial (Python web APIs)", "https://fastapi.tiangolo.com/tutorial/", "docs", 2, 10),
    ("REST APIs", "MDN - Server-side web programming", "https://developer.mozilla.org/en-US/docs/Learn/Server-side", "course", 1, 12),
]


def seed(db: Session):
    # admin account
    if not db.scalar(select(User).where(User.role == "admin")):
        admin = User(email=settings.admin_email.lower(), hashed_password=hash_password(settings.admin_password),
                     full_name="Platform Admin", role="admin")
        admin.profile = StudentProfile()
        db.add(admin)
        db.commit()

    if db.scalar(select(Skill).limit(1)):
        return  # catalog already seeded

    by_name: dict[str, Skill] = {}
    for name, (cat, aliases, _) in SKILLS.items():
        by_name[name] = Skill(name=name, category=cat, aliases=aliases)
        db.add(by_name[name])
    db.flush()
    for name, (_, _, prereqs) in SKILLS.items():
        by_name[name].prerequisites = [by_name[p] for p in prereqs]

    for title, (desc, demand, salary, reqs) in ROLES.items():
        role = CareerRole(title=title, description=desc, demand_score=demand, avg_salary_lpa=salary)
        for sk, lvl, imp in reqs:
            role.requirements.append(RoleSkill(skill_id=by_name[sk].id, required_level=lvl, importance=imp))
        db.add(role)

    for sk, qs in QUESTIONS.items():
        for text, opts, correct, diff, expl in qs:
            db.add(Question(skill_id=by_name[sk].id, text=text, options=opts, correct_index=correct,
                            difficulty=diff, explanation=expl))
    for sk, title, url, typ, lvl, hrs in RESOURCES:
        db.add(Resource(skill_id=by_name[sk].id, title=title, url=url, type=typ, level=lvl, duration_hours=hrs))
    db.commit()