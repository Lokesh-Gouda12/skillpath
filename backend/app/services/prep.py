"""Role-specific interview preparation, capstone project briefs, and ATS resume tips."""
from ..models import CareerRole


ROLE_PREP = {
    "Data Analyst": {
        "interview_questions": [
            {"type": "Technical", "difficulty": "Medium",
             "question": "Explain the difference between WHERE and HAVING in SQL, and when you would use a window function like ROW_NUMBER() vs GROUP BY.",
             "key_points": "WHERE filters rows before grouping; HAVING filters aggregated groups. Window functions retain individual row granularity while computing rankings or running totals across partitions."},
            {"type": "Technical", "difficulty": "Medium",
             "question": "How do you handle missing values, duplicate records, and outliers in a messy dataset before building an executive dashboard?",
             "key_points": "Profile nulls first (MCAR vs MAR), decide between imputation (median/mode) vs removal, deduplicate on composite business keys, and validate outliers with domain stakeholders instead of blindly dropping them."},
            {"type": "Scenario", "difficulty": "Hard",
             "question": "Weekly active users dropped 14% yesterday. Walk me through how you would diagnose the root cause.",
             "key_points": "Check instrumentation/ETL pipeline health first, segment by platform/region/cohort, compare with seasonality or recent product releases, and isolate funnel drop-offs."},
        ],
        "projects": [
            {"title": "E-Commerce Revenue & Retention Cohort Dashboard", "level": "Intermediate", "hours": 14,
             "skills": ["SQL", "Python", "Pandas", "Power BI"],
             "brief": "Analyze 100k+ order records to compute monthly customer cohorts, LTV, churn risk, and build an interactive KPI dashboard with executive takeaways."},
            {"title": "A/B Test Statistical Significance Analyzer", "level": "Advanced", "hours": 10,
             "skills": ["Python", "Statistics", "Data Visualization"],
             "brief": "Build an automated notebook that checks sample ratio mismatch, runs two-proportion z-tests / t-tests, and visualizes confidence intervals."},
        ],
        "resume_bullets": [
            "Built automated SQL & Power BI executive dashboards tracking 12+ revenue KPIs, reducing weekly reporting turnaround by 60%.",
            "Cleaned and analyzed 250K+ transaction rows using Python (Pandas) to identify high-churn customer cohorts and recommend retention triggers.",
        ],
    },
    "Backend Developer": {
        "interview_questions": [
            {"type": "Technical", "difficulty": "Medium",
             "question": "How do you prevent N+1 query problems in an ORM, and when would you add a composite database index?",
             "key_points": "Use eager loading (JOINs / selectinload), profile query plans with EXPLAIN ANALYZE, and place composite indexes with the highest-selectivity or equality-filtered columns first."},
            {"type": "System Design", "difficulty": "Hard",
             "question": "Design a rate-limited REST API service that supports idempotent payment or booking requests.",
             "key_points": "Use token bucket or sliding-window counters in Redis, require an Idempotency-Key header stored atomically with the response, and handle retries with exponential backoff."},
            {"type": "Technical", "difficulty": "Medium",
             "question": "Compare JWT stateless authentication vs server-side sessions. How do you handle token revocation?",
             "key_points": "JWTs scale horizontally without DB lookups per request but can't be trivially invalidated early without short expiries + refresh token rotation or a Redis blocklist."},
        ],
        "projects": [
            {"title": "Multi-Tenant Task & Webhook API with Rate Limiting", "level": "Intermediate", "hours": 18,
             "skills": ["Python", "REST APIs", "PostgreSQL", "Docker"],
             "brief": "Build a production-grade REST API with JWT RBAC, background job retries, OpenAPI docs, and containerized PostgreSQL migrations."},
            {"title": "URL Shortener & Real-Time Analytics Engine", "level": "Intermediate", "hours": 12,
             "skills": ["Python", "SQL", "Git", "Linux"],
             "brief": "Implement base62 short links, click event logging, indexed analytics endpoints, and automated integration tests."},
        ],
        "resume_bullets": [
            "Designed and shipped RESTful APIs serving 10K+ daily requests with <45ms p95 latency using indexed PostgreSQL queries and connection pooling.",
            "Containerized microservices with Docker and automated CI test pipelines, cutting deployment rollbacks to near zero.",
        ],
    },
    "Frontend Developer": {
        "interview_questions": [
            {"type": "Technical", "difficulty": "Medium",
             "question": "Explain how React reconciles the Virtual DOM, when keys matter in lists, and how you prevent unnecessary re-renders.",
             "key_points": "Keys preserve component identity across reorders (never use array index for dynamic lists). Optimize by lifting state cleanly, memoizing expensive computations, and splitting context."},
            {"type": "Technical", "difficulty": "Medium",
             "question": "How do you make a custom modal or dropdown fully accessible (WCAG AA) for keyboard and screen-reader users?",
             "key_points": "Manage focus trap, restore focus on close, handle Escape key, use semantic roles (role='dialog', aria-modal='true', aria-labelledby), and ensure contrast ratios."},
            {"type": "Performance", "difficulty": "Hard",
             "question": "A React page has a poor Largest Contentful Paint (LCP) and sluggish typing in a large table. How do you fix both?",
             "key_points": "Code-split heavy routes with lazy/Suspense, preload hero fonts/images, virtualize long tables, and debounce search/filter state updates."},
        ],
        "projects": [
            {"title": "Accessible Design System & Component Kit", "level": "Intermediate", "hours": 16,
             "skills": ["React", "TypeScript", "CSS", "HTML"],
             "brief": "Build 12+ reusable UI primitives (Modal, Combobox, Tabs, DataTable) with full keyboard navigation, dark mode tokens, and unit tests."},
            {"title": "Interactive Kanban & Sprint Analytics App", "level": "Intermediate", "hours": 14,
             "skills": ["JavaScript", "React", "REST APIs"],
             "brief": "Implement optimistic drag-and-drop updates, keyboard shortcuts, offline-friendly caching, and responsive mobile layouts."},
        ],
        "resume_bullets": [
            "Engineered responsive React + TypeScript interfaces with WCAG AA keyboard accessibility, improving Lighthouse performance score from 68 to 97.",
            "Reduced bundle size by 38% via route-level code splitting and memoized state selectors across data-heavy views.",
        ],
    },
    "Full Stack Developer": {
        "interview_questions": [
            {"type": "Architecture", "difficulty": "Hard",
             "question": "Walk through what happens end-to-end when a user submits a checkout form—from browser validation to database commit.",
             "key_points": "Client validation, HTTPS TLS handshake, CORS/auth middleware, schema validation, ACID database transaction with row locking, and clean error states."},
            {"type": "Technical", "difficulty": "Medium",
             "question": "When would you choose SQL (PostgreSQL) over NoSQL (MongoDB) for a new application?",
             "key_points": "Choose SQL for relational integrity, complex joins, and strict ACID transactions; choose NoSQL for flexible/evolving document schemas or high-throughput unstructured logs."},
        ],
        "projects": [
            {"title": "SaaS Subscription & Team Workspace Platform", "level": "Advanced", "hours": 24,
             "skills": ["React", "Node.js", "SQL", "REST APIs", "Git"],
             "brief": "Build an end-to-end multi-user app with role-based permissions, REST API, persistent database, and automated deployment."},
        ],
        "resume_bullets": [
            "Architected full-stack web features across React, Node.js, and SQL databases, owning schema design, API contracts, and responsive UI.",
        ],
    },
    "Machine Learning Engineer": {
        "interview_questions": [
            {"type": "Technical", "difficulty": "Medium",
             "question": "How do you diagnose and fix high variance (overfitting) vs high bias (underfitting), and why is data leakage so dangerous?",
             "key_points": "Compare train vs validation learning curves. Regularize/gather data for overfitting; increase model capacity/features for underfitting. Always fit scalers/encoders inside CV folds only."},
            {"type": "MLOps", "difficulty": "Hard",
             "question": "How do you monitor a deployed classification model in production for feature drift and silent accuracy degradation?",
             "key_points": "Track PSI/KS drift on input distributions, log prediction confidence histograms, set up delayed ground-truth feedback loops, and automate retraining triggers."},
        ],
        "projects": [
            {"title": "End-to-End Churn Prediction Pipeline + FastAPI Inference", "level": "Advanced", "hours": 22,
             "skills": ["Python", "Machine Learning", "Pandas", "Statistics"],
             "brief": "Train calibrated gradient-boosted models with cross-validation, explain predictions with SHAP values, and serve real-time scores via API."},
        ],
        "resume_bullets": [
            "Trained and validated scikit-learn classification pipelines with stratified k-fold CV, improving precision-recall AUC by 14% over baseline.",
        ],
    },
    "DevOps Engineer": {
        "interview_questions": [
            {"type": "Technical", "difficulty": "Medium",
             "question": "How do multi-stage Docker builds reduce image size and improve container security?",
             "key_points": "Compile dependencies in a builder stage and copy only runtime artifacts into a minimal distroless/alpine final image, eliminating compilers and reducing CVEs."},
            {"type": "Scenario", "difficulty": "Hard",
             "question": "A Kubernetes Pod is stuck in CrashLoopBackOff right after a release. What is your exact debugging sequence?",
             "key_points": "Inspect `kubectl describe pod`, check previous container logs (`--previous`), verify ConfigMap/Secret mounts, liveness probe thresholds, and OOMKilled exit codes."},
        ],
        "projects": [
            {"title": "Zero-Downtime CI/CD Pipeline with Docker & Kubernetes", "level": "Advanced", "hours": 20,
             "skills": ["Linux", "Docker", "Kubernetes", "CI/CD", "AWS"],
             "brief": "Automate lint, test, container image scanning, and rolling deployments to a Kubernetes cluster with health checks."},
        ],
        "resume_bullets": [
            "Automated build, security scan, and rolling deployment pipelines using GitHub Actions and Docker, cutting release cycle time by 70%.",
        ],
    },
    "Cybersecurity Analyst": {
        "interview_questions": [
            {"type": "Technical", "difficulty": "Medium",
             "question": "Explain the OWASP Top 10 risks like SQL Injection and XSS, and how parameterized queries and CSP mitigate them.",
             "key_points": "Prepared statements separate SQL code from user data; output encoding + strict Content-Security-Policy (CSP) + HttpOnly cookies neutralize XSS payloads."},
            {"type": "Scenario", "difficulty": "Hard",
             "question": "You detect anomalous outbound SSH/HTTPS traffic from an internal Linux server at 3 AM. What are your incident response steps?",
             "key_points": "Contain (isolate host network without wiping volatile memory), preserve logs/artifacts, identify entry vector & compromised credentials, eradicate, and run post-incident review."},
        ],
        "projects": [
            {"title": "Automated Web Vulnerability & Log Anomaly Scanner", "level": "Intermediate", "hours": 16,
             "skills": ["Cybersecurity", "Linux", "Python", "Network Security"],
             "brief": "Parse auth/web server logs for brute-force & injection patterns and generate structured SOC triage alerts."},
        ],
        "resume_bullets": [
            "Conducted OWASP vulnerability assessments and log correlation analysis across Linux hosts, remediating critical misconfigurations.",
        ],
    },
    "Cloud Solutions Architect": {
        "interview_questions": [
            {"type": "Architecture", "difficulty": "Hard",
             "question": "Design a highly available, multi-AZ web architecture on AWS that optimizes both latency and monthly cost.",
             "key_points": "Use CloudFront + S3 for static assets, ALB across 2+ AZs, auto-scaling stateless compute, Multi-AZ RDS with read replicas, and VPC private subnets with least-privilege IAM."},
        ],
        "projects": [
            {"title": "Multi-AZ Serverless & Containerized Reference Architecture", "level": "Advanced", "hours": 18,
             "skills": ["AWS", "Docker", "CI/CD", "Linux"],
             "brief": "Provision VPC subnets, IAM least-privilege roles, auto-scaling services, and cost/uptime monitoring dashboards."},
        ],
        "resume_bullets": [
            "Designed fault-tolerant multi-AZ cloud architectures on AWS following least-privilege IAM and automated backup policies.",
        ],
    },
    "UI/UX Product Designer": {
        "interview_questions": [
            {"type": "Design Process", "difficulty": "Medium",
             "question": "Walk me through a product redesign where user research contradicted your initial design hypothesis.",
             "key_points": "Explain usability testing setup, observable user friction, how you iterated wireframes, and the measurable uplift in task completion rate."},
        ],
        "projects": [
            {"title": "End-to-End SaaS Onboarding Case Study & Design System", "level": "Intermediate", "hours": 18,
             "skills": ["Figma", "UI/UX Design", "HTML", "CSS"],
             "brief": "Conduct heuristic evaluation, build interactive Figma prototypes with reusable tokens/components, and validate with 5 user tests."},
        ],
        "resume_bullets": [
            "Created scalable Figma component libraries and interactive prototypes validated through moderated usability testing.",
        ],
    },
}


def build_prep_for_role(role: CareerRole, levels: dict[int, int]) -> dict:
    """Return role-specific interview prep, capstone projects, and resume tips."""
    reqs = [r for r in role.requirements if r.skill.is_active]
    missing_skills = [r.skill.name for r in reqs if levels.get(r.skill_id, 0) < r.required_level]
    strong_skills = [r.skill.name for r in reqs if levels.get(r.skill_id, 0) >= r.required_level]

    preset = ROLE_PREP.get(role.title)
    if preset:
        questions = list(preset["interview_questions"])
        projects = list(preset["projects"])
        bullets = list(preset["resume_bullets"])
    else:
        top_skills = [r.skill.name for r in sorted(reqs, key=lambda x: -x.importance)[:4]]
        skill_str = ", ".join(top_skills) if top_skills else role.title
        questions = [
            {
                "type": "Technical",
                "difficulty": "Medium",
                "question": f"Which core principles in {skill_str} matter most when shipping production work as a {role.title}?",
                "key_points": f"Explain trade-offs, testing/validation strategies, and real bottlenecks you have solved using {skill_str}.",
            },
            {
                "type": "Scenario",
                "difficulty": "Hard",
                "question": f"Describe a challenging project where you applied {top_skills[0] if top_skills else role.title} under tight constraints.",
                "key_points": "Structure with Situation, Task, Action, and quantifiable Result (STAR) highlighting technical ownership.",
            },
        ]
        projects = [
            {
                "title": f"Production {role.title} Capstone",
                "level": "Intermediate",
                "hours": 16,
                "skills": top_skills,
                "brief": f"Build a portfolio-ready project demonstrating {skill_str} with clean documentation, tests, and measurable outcomes.",
            }
        ]
        bullets = [
            f"Applied {skill_str} to deliver reliable {role.title.lower()} deliverables with clear metrics and documentation.",
        ]

    # Always include 2 high-signal behavioral questions tailored to any industry interview
    behavioral = [
        {"type": "Behavioral", "difficulty": "Medium",
         "question": "Tell me about a time you received critical feedback on your work. How did you respond?",
         "key_points": "Show zero defensiveness, concrete steps taken to address the root issue, and how it improved future standards."},
        {"type": "Behavioral", "difficulty": "Medium",
         "question": "How do you prioritize when multiple urgent tasks compete for your deadline?",
         "key_points": "Demonstrate impact-vs-effort triage, proactive stakeholder communication, and clear scope negotiation."},
    ]

    return {
        "role": {"id": role.id, "title": role.title, "description": role.description},
        "focus_skills": missing_skills[:4],
        "strong_skills": strong_skills[:4],
        "interview_questions": questions + behavioral,
        "projects": projects,
        "resume_bullets": bullets,
    }
