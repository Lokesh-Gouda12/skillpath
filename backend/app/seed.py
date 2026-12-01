"""Starter & industry catalog data. Safely upserts missing items so existing DBs upgrade cleanly."""
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import (
    Activity,
    Attempt,
    CareerRole,
    Question,
    Resource,
    RoleSkill,
    Skill,
    StudentProfile,
    User,
    UserSkill,
    now,
)
from .security import hash_password
from .services.engine import generate_roadmap, get_levels

# name: (category, aliases, prerequisites)
SKILLS = {
    "Python": ("Programming", ["py", "python3"], []),
    "Java": ("Programming", ["core java", "jdk"], []),
    "JavaScript": ("Programming", ["js", "es6", "ecmascript"], []),
    "TypeScript": ("Programming", ["ts"], ["JavaScript"]),
    "Data Structures & Algorithms": ("Computer Science", ["dsa", "data structures", "algorithms"], []),
    "System Design": ("Computer Science", ["distributed systems", "architecture", "scalability"], ["REST APIs"]),
    "SQL": ("Databases", ["mysql", "sqlite", "t-sql"], []),
    "PostgreSQL": ("Databases", ["postgres"], ["SQL"]),
    "MongoDB": ("Databases", ["mongo", "nosql"], []),
    "Redis": ("Databases", ["caching", "in-memory cache"], []),
    "HTML": ("Web", ["html5"], []),
    "CSS": ("Web", ["css3", "tailwind", "bootstrap", "scss"], ["HTML"]),
    "React": ("Web", ["react.js", "reactjs", "next.js"], ["JavaScript", "HTML", "CSS"]),
    "Node.js": ("Web", ["node", "nodejs", "express", "expressjs"], ["JavaScript"]),
    "REST APIs": ("Web", ["rest api", "restful", "api development", "openapi"], []),
    "Django": ("Web", ["flask", "fastapi"], ["Python"]),
    "Git": ("Tools", ["github", "gitlab", "version control"], []),
    "Linux": ("Tools", ["ubuntu", "bash", "shell scripting"], []),
    "Excel": ("Data", ["microsoft excel", "spreadsheets", "advanced excel"], []),
    "Statistics": ("Data", ["statistical analysis", "probability", "a/b testing"], []),
    "Pandas": ("Data", ["dataframe"], ["Python"]),
    "NumPy": ("Data", [], ["Python"]),
    "Data Visualization": ("Data", ["matplotlib", "seaborn", "tableau", "data visualisation"], ["Pandas"]),
    "Power BI": ("Data", ["powerbi", "dax"], ["Excel"]),
    "Apache Spark": ("Data", ["spark", "pyspark", "etl", "data pipelines"], ["Python", "SQL"]),
    "Machine Learning": ("AI / ML", ["ml", "scikit-learn", "sklearn"], ["Python", "Statistics"]),
    "Deep Learning": ("AI / ML", ["neural networks", "tensorflow", "pytorch", "keras"], ["Machine Learning"]),
    "Generative AI & LLMs": ("AI / ML", ["llm", "rag", "prompt engineering", "langchain", "openai"], ["Python"]),
    "Docker": ("DevOps", ["containers", "containerization"], ["Linux"]),
    "Kubernetes": ("DevOps", ["k8s", "helm"], ["Docker"]),
    "CI/CD": ("DevOps", ["jenkins", "github actions", "continuous integration"], ["Git"]),
    "Terraform": ("DevOps", ["iac", "infrastructure as code"], ["Linux"]),
    "AWS": ("Cloud", ["amazon web services", "ec2", "s3", "iam"], ["Linux"]),
    "Cybersecurity": ("Security", ["infosec", "owasp", "appsec", "soc"], ["Linux"]),
    "Network Security": ("Security", ["tcp/ip", "firewalls", "wireshark", "siem"], ["Linux"]),
    "Flutter": ("Mobile", ["dart", "cross-platform mobile"], []),
    "React Native": ("Mobile", ["mobile apps", "expo"], ["React"]),
    "Figma": ("Product & Design", ["wireframing", "prototyping", "design systems"], []),
    "UI/UX Design": ("Product & Design", ["user research", "usability testing", "ux", "ui"], ["Figma"]),
    "Product Management": ("Product & Design", ["product strategy", "prd", "roadmap planning", "agile"], ["Communication"]),
    "Communication": ("Soft Skills", ["presentation skills", "public speaking", "stakeholder management"], []),
    "Problem Solving": ("Soft Skills", ["analytical thinking", "critical thinking"], []),
}

# role: (description, demand, salary LPA, [(skill, required level 1-3, importance 1-5)])
ROLES = {
    "Data Analyst": (
        "Turn raw data into insights, KPIs, and interactive dashboards that drive business decisions.",
        86, 7.0,
        [("SQL", 3, 5), ("Excel", 3, 4), ("Python", 2, 4), ("Pandas", 2, 4), ("Statistics", 2, 4),
         ("Data Visualization", 2, 4), ("Power BI", 2, 3), ("Communication", 2, 3)],
    ),
    "Backend Developer": (
        "Architect reliable servers, high-throughput APIs, and relational databases that power applications.",
        89, 8.5,
        [("Python", 3, 5), ("REST APIs", 3, 5), ("SQL", 2, 4), ("Git", 2, 4), ("PostgreSQL", 2, 3),
         ("Docker", 2, 3), ("Data Structures & Algorithms", 2, 3), ("Linux", 2, 2), ("Django", 2, 3)],
    ),
    "Frontend Developer": (
        "Craft fast, accessible, and responsive web interfaces with modern JavaScript frameworks.",
        84, 7.5,
        [("HTML", 3, 5), ("CSS", 3, 5), ("JavaScript", 3, 5), ("React", 3, 5),
         ("TypeScript", 2, 4), ("Git", 2, 3), ("REST APIs", 2, 3), ("UI/UX Design", 1, 2)],
    ),
    "Full Stack Developer": (
        "Own web products end to end—from responsive frontend UI to backend APIs and data models.",
        91, 9.5,
        [("JavaScript", 3, 5), ("React", 2, 4), ("Node.js", 2, 4), ("TypeScript", 2, 3), ("SQL", 2, 3),
         ("MongoDB", 2, 3), ("REST APIs", 2, 4), ("Git", 2, 3), ("HTML", 2, 3), ("CSS", 2, 3)],
    ),
    "Machine Learning Engineer": (
        "Design, train, evaluate, and deploy production machine learning and LLM-powered systems.",
        93, 12.0,
        [("Python", 3, 5), ("Machine Learning", 3, 5), ("Statistics", 3, 4), ("Pandas", 2, 4),
         ("NumPy", 2, 3), ("Deep Learning", 2, 4), ("Generative AI & LLMs", 2, 3), ("SQL", 2, 3), ("Git", 2, 2)],
    ),
    "DevOps Engineer": (
        "Automate builds, testing, container orchestration, and cloud reliability at production scale.",
        87, 10.5,
        [("Linux", 3, 5), ("Docker", 3, 5), ("CI/CD", 3, 5), ("Git", 2, 4), ("Kubernetes", 2, 4),
         ("AWS", 2, 4), ("Terraform", 2, 3), ("Python", 2, 3)],
    ),
    "Cloud Solutions Architect": (
        "Design fault-tolerant, cost-optimized multi-region cloud infrastructure and enterprise systems.",
        90, 14.0,
        [("AWS", 3, 5), ("System Design", 3, 5), ("Linux", 2, 4), ("Docker", 2, 4),
         ("Kubernetes", 2, 3), ("Terraform", 2, 4), ("Network Security", 2, 3), ("Communication", 2, 3)],
    ),
    "Cybersecurity Analyst": (
        "Protect applications, networks, and cloud workloads through threat detection and security audits.",
        88, 9.5,
        [("Cybersecurity", 3, 5), ("Network Security", 3, 5), ("Linux", 3, 4), ("Python", 2, 3),
         ("SQL", 2, 3), ("AWS", 2, 3), ("Communication", 2, 3)],
    ),
    "Data Engineer": (
        "Build scalable ETL pipelines, data warehouses, and streaming architectures for analytics and AI.",
        91, 11.5,
        [("Python", 3, 5), ("SQL", 3, 5), ("PostgreSQL", 2, 4), ("Apache Spark", 3, 5),
         ("AWS", 2, 3), ("Docker", 2, 3), ("Linux", 2, 3), ("Git", 2, 2)],
    ),
    "Mobile App Developer": (
        "Build smooth, offline-ready iOS and Android applications with native-grade performance.",
        81, 8.5,
        [("JavaScript", 2, 4), ("React", 2, 4), ("React Native", 3, 5), ("Flutter", 2, 3),
         ("TypeScript", 2, 4), ("REST APIs", 2, 4), ("Git", 2, 3)],
    ),
    "UI/UX Product Designer": (
        "Transform complex workflows into intuitive user journeys, wireframes, and scalable design systems.",
        83, 8.0,
        [("Figma", 3, 5), ("UI/UX Design", 3, 5), ("HTML", 2, 3), ("CSS", 2, 3),
         ("Communication", 3, 4), ("Problem Solving", 2, 4)],
    ),
    "Technical Product Manager": (
        "Align customer problems, engineering execution, and data metrics to ship high-impact products.",
        85, 13.0,
        [("Product Management", 3, 5), ("Communication", 3, 5), ("Problem Solving", 3, 4),
         ("SQL", 2, 3), ("Statistics", 2, 3), ("UI/UX Design", 2, 3), ("REST APIs", 1, 2)],
    ),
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
        ("How do window functions like ROW_NUMBER() differ from GROUP BY?", ["They collapse rows into one", "They compute values across rows without collapsing them", "They only work on strings", "They replace WHERE"], 1, 3, "Window functions retain individual row granularity."),
    ],
    "JavaScript": [
        ("Which keyword declares a block-scoped variable that can be reassigned?", ["var", "let", "const", "static"], 1, 1, "let is block scoped and reassignable."),
        ("What does typeof null return?", ["'null'", "'undefined'", "'object'", "'number'"], 2, 2, "A long-standing quirk of JavaScript."),
        ("Which array method returns a NEW array by transforming every element?", ["forEach", "map", "push", "splice"], 1, 1, "map returns a new array."),
        ("What does === check?", ["Value only", "Value and type", "Reference only", "Type only"], 1, 1, "Strict equality checks both."),
        ("What is a Promise?", ["An object representing the eventual result of an async operation", "A loop type", "A CSS feature", "A kind of variable scope"], 0, 3, "Promises model async completion or failure."),
    ],
    "TypeScript": [
        ("What is the main benefit of TypeScript over plain JavaScript?", ["Static type checking before runtime", "Faster browser CSS parsing", "Built-in SQL database", "No need for HTML"], 0, 1, "TypeScript catches type bugs at compile time."),
        ("Which keyword defines a reusable object shape in TypeScript?", ["interface", "module", "schema", "struct"], 0, 1, "interface (or type) describes object shapes."),
        ("What does the 'unknown' type enforce compared to 'any'?", ["Requires type narrowing before use", "Allows calling any method unsafely", "Converts values to strings", "Only works for numbers"], 0, 2, "unknown is type-safe and must be narrowed before operations."),
        ("What are Generics (<T>) used for?", ["Writing reusable, type-safe components and functions", "Encrypting API keys", "Creating CSS grids", "Replacing async/await"], 0, 3, "Generics parameterize types cleanly."),
    ],
    "React": [
        ("Which hook manages local component state in React?", ["useEffect", "useState", "useRef", "useMemo"], 1, 1, "useState stores reactive component state."),
        ("Why should list items in JSX have a stable 'key' prop?", ["Helps React track identity across updates and reorders", "Makes CSS animations faster", "Required for HTML5 validation", "Encrypts component props"], 0, 2, "Keys let React's reconciler match items accurately."),
        ("When does useEffect with an empty dependency array [] run?", ["Once after initial mount", "Before every render", "Only when state mutates", "Never"], 0, 2, "An empty array runs the effect once on mount."),
        ("What is lifting state up?", ["Moving shared state to the closest common parent component", "Storing everything in localStorage", "Using global window variables", "Removing props from children"], 0, 3, "Lifting state keeps sibling components synchronized."),
    ],
    "Node.js": [
        ("What engine executes JavaScript inside Node.js?", ["V8", "SpiderMonkey", "JVM", "Chakra"], 0, 1, "Node.js runs on Chrome's V8 JavaScript engine."),
        ("Which model enables Node.js to handle high concurrency efficiently?", ["Non-blocking event loop with async I/O", "Spawning an OS thread per byte", "Synchronous polling only", "Browser DOM threads"], 0, 2, "The single-threaded event loop delegates async I/O cleanly."),
        ("Which built-in module handles file system operations in Node.js?", ["fs", "http", "path", "os"], 0, 1, "The fs module reads and writes files."),
        ("What is Express middleware?", ["Functions with access to req, res, and next() in the request pipeline", "A SQL table type", "A CSS preprocessor", "A React hook"], 0, 3, "Middleware runs sequentially to handle auth, logging, parsing, etc."),
    ],
    "REST APIs": [
        ("Which HTTP method is idempotent and typically replaces a resource?", ["POST", "PUT", "CONNECT", "PATCH"], 1, 2, "PUT replaces a resource idempotently."),
        ("Which HTTP status code indicates a resource was successfully created?", ["200", "201", "204", "301"], 1, 1, "201 Created is standard after creating a resource."),
        ("What does HTTP status code 429 mean?", ["Unauthorized", "Not Found", "Too Many Requests", "Internal Server Error"], 2, 2, "429 signals rate limiting."),
        ("Why are API versions (like /v1/) or backward-compatible schemas important?", ["Prevent breaking existing client integrations when evolving APIs", "Make URLs longer", "Avoid HTTPS", "Bypass authentication"], 0, 3, "Versioning protects existing consumers."),
    ],
    "HTML": [
        ("Which tag defines the largest heading?", ["<h6>", "<head>", "<h1>", "<header>"], 2, 1, "h1 is the top-level heading."),
        ("Which attribute provides alternative text for an image?", ["title", "alt", "src", "name"], 1, 1, "alt helps accessibility and SEO."),
        ("Which element is the semantic container for navigation links?", ["<div>", "<nav>", "<section>", "<span>"], 1, 2, "<nav> describes navigation."),
        ("Which attribute links a <label> explicitly to an <input>?", ["name", "for", "id", "target"], 1, 2, "label's 'for' matches the input's 'id'."),
    ],
    "CSS": [
        ("Which property changes the text colour?", ["font-color", "text-color", "color", "foreground"], 2, 1, "color sets text colour."),
        ("Which declaration turns an element into a flex container?", ["display: flex", "flex: container", "position: flex", "layout: flex"], 0, 1, "display: flex enables flexbox."),
        ("Which unit is relative to the root element's font size?", ["em", "rem", "px", "vh"], 1, 2, "rem = root em."),
        ("In CSS Grid, what does 'grid-template-columns: repeat(3, 1fr)' create?", ["Three equal-width flexible columns", "Three fixed 1px rows", "A hidden column", "Three stacked flex items"], 0, 3, "1fr shares available track space equally."),
    ],
    "Git": [
        ("Which command records staged changes as a commit?", ["git push", "git commit", "git add", "git pull"], 1, 1, "git commit saves a snapshot."),
        ("Which command downloads a copy of a remote repository?", ["git clone", "git fork", "git init", "git fetch-all"], 0, 1, "git clone copies a repo."),
        ("What does git stash do?", ["Temporarily shelves uncommitted changes", "Deletes the repository", "Creates a new remote", "Pushes to main"], 0, 2, "Stash saves work in progress."),
        ("Which command merges another branch into the current one?", ["git join", "git merge", "git combine", "git attach"], 1, 1, "git merge integrates branches."),
    ],
    "Linux": [
        ("Which command lists files including hidden ones with detailed permissions?", ["ls -la", "cd -a", "pwd -l", "cat -h"], 0, 1, "ls -la lists all files in long format."),
        ("What does 'chmod 755 script.sh' do?", ["Grants rwx to owner, rx to group and others", "Deletes the script", "Compresses the folder", "Changes file owner to root"], 0, 2, "7=rwx, 5=r-x."),
        ("Which command searches recursively for a text pattern inside files?", ["grep -r", "mv -f", "ping -c", "df -h"], 0, 2, "grep -r searches patterns recursively."),
        ("Which command inspects currently listening TCP/UDP sockets on modern Linux?", ["ss -tulnp", "mkdir -p", "tail -n", "tar -xzf"], 0, 3, "ss displays socket statistics."),
    ],
    "Docker": [
        ("What is the difference between a Docker image and a container?", ["An image is a read-only template; a container is a running instance", "They are identical", "A container builds images", "Images only run on Windows"], 0, 1, "Containers are live instances created from images."),
        ("Which file defines the instructions to build a Docker image?", ["Dockerfile", "Dockerconfig.json", "Makefile", "Container.yml"], 0, 1, "Dockerfile specifies layers and commands."),
        ("Why use multi-stage builds in a Dockerfile?", ["To keep final images small and free of build tools", "To run multiple OS kernels", "To disable networking", "To skip caching"], 0, 3, "Multi-stage builds copy only runtime artifacts to the final image."),
        ("Which flag maps host port 8080 to container port 80?", ["-p 8080:80", "-v 8080:80", "-e 8080=80", "-n 80:8080"], 0, 2, "-p host:container publishes ports."),
    ],
    "AWS": [
        ("Which AWS service provides object storage with high durability?", ["Amazon S3", "Amazon EC2", "Amazon RDS", "AWS Lambda"], 0, 1, "S3 stores objects at 99.999999999% durability."),
        ("What is the purpose of AWS IAM?", ["Manage users, roles, and least-privilege access policies", "Host static websites", "Run SQL queries", "Balance HTTP traffic"], 0, 1, "IAM governs authentication and authorization."),
        ("Which AWS service runs serverless code without provisioning servers?", ["AWS Lambda", "Amazon EBS", "Amazon VPC", "AWS Direct Connect"], 0, 2, "Lambda executes functions on demand."),
        ("Why deploy an RDS database across multiple Availability Zones (Multi-AZ)?", ["Automatic failover and high availability", "Cheaper S3 storage", "Faster CSS loading", "Disabling backups"], 0, 3, "Multi-AZ maintains a synchronous standby replica."),
    ],
    "Pandas": [
        ("Which Pandas structure represents a 2-dimensional labeled table?", ["DataFrame", "Series", "Tuple", "Tensor"], 0, 1, "DataFrame is a 2D table; Series is 1D."),
        ("Which method summarizes missing values per column?", ["df.isna().sum()", "df.drop_nulls()", "df.count_zero()", "df.head()"], 0, 2, "isna().sum() counts NaNs in each column."),
        ("How do you filter rows where column 'age' is greater than 25?", ["df[df['age'] > 25]", "df.filter('age > 25')", "df.where_row(age > 25)", "df.select(age > 25)"], 0, 1, "Boolean indexing selects matching rows."),
        ("Which method combines two DataFrames on a shared key column?", ["pd.merge()", "pd.split()", "df.pivot_all()", "df.describe()"], 0, 2, "pd.merge performs SQL-style joins."),
    ],
    "Statistics": [
        ("Which measure of central tendency is least affected by extreme outliers?", ["Median", "Mean", "Range", "Variance"], 0, 1, "Median depends on order, not extreme magnitudes."),
        ("What does a p-value < 0.05 typically indicate in an A/B test?", ["Result is unlikely under the null hypothesis at the 5% significance level", "100% guarantee of causation", "Zero variance in data", "Sample size was too small"], 0, 2, "p < alpha rejects the null hypothesis."),
        ("What is standard deviation?", ["Square root of variance, measuring spread around the mean", "Difference between max and min", "The middle value", "Sum of all samples"], 0, 1, "Standard deviation quantifies dispersion."),
        ("When comparing skewed income distributions, what should you inspect alongside the mean?", ["Median and IQR (percentiles)", "Only the maximum", "Alphabetical order", "Mode of IDs"], 0, 3, "Median and percentiles resist right-skew."),
    ],
    "Machine Learning": [
        ("What is overfitting in machine learning?", ["Model memorizes training noise and generalizes poorly to unseen data", "Model trains too fast", "Dataset has too many rows", "Accuracy is 100% on test set"], 0, 1, "Overfitting yields low train error but high test error."),
        ("Why do we split data into train, validation, and test sets?", ["To tune hyperparameters without leaking test evaluation", "To duplicate rows", "To avoid feature scaling", "To delete labels"], 0, 2, "Keeping test data untouched ensures unbiased evaluation."),
        ("Which metric is better than raw accuracy on a 99% vs 1% imbalanced fraud dataset?", ["Precision-Recall AUC / F1-score", "Mean Squared Error", "R-squared", "Training time"], 0, 3, "Accuracy can be 99% by predicting only the majority class."),
        ("Which algorithm builds an ensemble of sequential trees correcting prior errors?", ["Gradient Boosting (XGBoost / LightGBM)", "K-Means Clustering", "PCA", "Linear Regression"], 0, 2, "Boosting iteratively reduces residual errors."),
    ],
    "Data Structures & Algorithms": [
        ("What is the average time complexity of hash table lookup?", ["O(1)", "O(n)", "O(n log n)", "O(n^2)"], 0, 1, "Hashing provides amortized O(1) lookup."),
        ("Which data structure follows Last-In, First-Out (LIFO)?", ["Stack", "Queue", "Min-Heap", "Trie"], 0, 1, "Stacks push and pop from the top."),
        ("Which traversal visits nodes level by level in a binary tree?", ["Breadth-First Search (BFS)", "Preorder DFS", "Inorder DFS", "Postorder DFS"], 0, 2, "BFS uses a queue for level-order traversal."),
        ("What is the worst-case time complexity of Merge Sort?", ["O(n log n)", "O(n^2)", "O(log n)", "O(n)"], 0, 2, "Merge Sort guarantees O(n log n) in all cases."),
    ],
    "Cybersecurity": [
        ("What is the principle of least privilege?", ["Granting users/services only the minimum permissions needed", "Sharing admin passwords", "Disabling all firewalls", "Using HTTP instead of HTTPS"], 0, 1, "Least privilege limits blast radius."),
        ("How do parameterized SQL queries prevent SQL Injection?", ["They separate SQL command structure from user-supplied parameters", "They hide database names in HTML", "They compress SQL strings", "They disable SELECT"], 0, 2, "User input is never interpreted as executable SQL."),
        ("What does XSS (Cross-Site Scripting) allow an attacker to do?", ["Inject malicious scripts executed in a victim's browser", "Crack BIOS passwords", "Bypass physical locks", "Format a hard drive remotely"], 0, 2, "XSS executes unauthorized JS in the victim's origin."),
        ("What is the primary goal of a Security Operations Center (SOC) SIEM tool?", ["Centralize logs and correlate security alerts in real time", "Edit React components", "Host static images", "Compile Java code"], 0, 3, "SIEM aggregates and detects anomalous activity."),
    ],
    "Figma": [
        ("What does Auto Layout in Figma enable?", ["Responsive frames that resize and space children automatically", "Automatic SQL schema generation", "3D video rendering", "Exporting Python code"], 0, 1, "Auto Layout mimics CSS Flexbox for dynamic components."),
        ("Why use Design Tokens / Variables in Figma?", ["Keep colors, spacing, and typography consistent across themes", "Increase image file size", "Disable prototyping", "Lock layers permanently"], 0, 2, "Tokens ensure scalable design-to-code consistency."),
        ("What are Component Variants used for?", ["Grouping states like hover, disabled, and sizes under one component", "Deleting unused pages", "Generating random fonts", "Compressing PNGs"], 0, 2, "Variants organize component states cleanly."),
    ],
    "Product Management": [
        ("What is the primary purpose of a Product Requirements Document (PRD)?", ["Align engineering, design, and stakeholders on problem, scope, and success metrics", "Replace git commits", "Write CSS stylesheets", "Track payroll"], 0, 1, "A PRD clarifies what to build and why."),
        ("Which prioritization framework scores ideas by Reach, Impact, Confidence, and Effort?", ["RICE", "FIFO", "SOLID", "TCP"], 0, 2, "RICE quantifies feature priority objectively."),
        ("What distinguishes an outcome metric from an output metric?", ["Outcomes measure user/business value; outputs measure items shipped", "Outputs are always revenue", "They mean the exact same thing", "Outcomes count lines of code"], 0, 3, "Shipping 10 features is output; lifting retention by 8% is outcome."),
    ],
    "Communication": [
        ("What makes an executive summary effective?", ["Leading with the bottom-line recommendation backed by concise data", "Listing every raw log line", "Using maximum jargon", "Hiding risks until the end"], 0, 1, "Bottom-Line Up Front (BLUF) respects stakeholder time."),
        ("During a technical disagreement, what builds the strongest alignment?", ["Framing trade-offs around shared user impact and measurable criteria", "Speaking loudest", "Ignoring constraints", "Avoiding documentation"], 0, 2, "Objective criteria resolve debates constructively."),
        ("How should you communicate a project delay to stakeholders?", ["Flag early with root cause, revised timeline, and mitigation options", "Wait until the deadline passes", "Blame teammates", "Stop replying"], 0, 2, "Early transparency preserves trust and enables options."),
    ],
}

RESOURCES = [  # (skill, title, url, type, level, hours)
    ("Python", "Official Python Tutorial", "https://docs.python.org/3/tutorial/", "docs", 1, 10),
    ("Python", "freeCodeCamp - Scientific Computing with Python", "https://www.freecodecamp.org/learn/scientific-computing-with-python/", "course", 2, 30),
    ("Java", "Java Programming MOOC (University of Helsinki)", "https://java-programming.mooc.fi/", "course", 1, 25),
    ("SQL", "SQLBolt - Learn SQL with interactive lessons", "https://sqlbolt.com/", "course", 1, 6),
    ("SQL", "Mode Analytics SQL Tutorial", "https://mode.com/sql-tutorial/", "article", 2, 8),
    ("PostgreSQL", "PostgreSQL Tutorial", "https://www.postgresqltutorial.com/", "article", 2, 12),
    ("MongoDB", "MongoDB University Free Courses", "https://learn.mongodb.com/", "course", 1, 10),
    ("JavaScript", "MDN - JavaScript Guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", "docs", 1, 20),
    ("JavaScript", "JavaScript.info - Modern JS Tutorial", "https://javascript.info/", "article", 2, 18),
    ("TypeScript", "TypeScript Handbook (Official)", "https://www.typescriptlang.org/docs/handbook/intro.html", "docs", 2, 10),
    ("HTML", "MDN - Learn HTML", "https://developer.mozilla.org/en-US/docs/Learn/HTML", "course", 1, 10),
    ("CSS", "MDN - Learn CSS", "https://developer.mozilla.org/en-US/docs/Learn/CSS", "course", 1, 12),
    ("CSS", "Web.dev - Learn Responsive Design", "https://web.dev/learn/design/", "course", 2, 8),
    ("React", "React - Official Learn Guide", "https://react.dev/learn", "docs", 1, 15),
    ("Node.js", "Node.js Official Learn Guide", "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs", "docs", 1, 12),
    ("REST APIs", "MDN - Server-side web programming", "https://developer.mozilla.org/en-US/docs/Learn/Server-side", "course", 1, 12),
    ("Django", "FastAPI Tutorial (Python web APIs)", "https://fastapi.tiangolo.com/tutorial/", "docs", 2, 10),
    ("Git", "Pro Git Book", "https://git-scm.com/book/en/v2", "docs", 1, 8),
    ("Linux", "Linux Journey - Interactive Fundamentals", "https://linuxjourney.com/", "course", 1, 10),
    ("Excel", "Excel Easy - Formulas & Pivot Tables", "https://www.excel-easy.com/", "article", 1, 8),
    ("Statistics", "Khan Academy - Statistics & Probability", "https://www.khanacademy.org/math/statistics-probability", "course", 1, 18),
    ("Pandas", "Pandas - Getting Started", "https://pandas.pydata.org/docs/getting_started/index.html", "docs", 1, 8),
    ("NumPy", "NumPy Quickstart Tutorial", "https://numpy.org/doc/stable/user/quickstart.html", "docs", 1, 6),
    ("Data Visualization", "Kaggle - Data Visualization Micro-Course", "https://www.kaggle.com/learn/data-visualization", "course", 1, 6),
    ("Power BI", "Microsoft Learn - Get Started with Power BI", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi", "course", 1, 10),
    ("Apache Spark", "Apache Spark Quick Start", "https://spark.apache.org/docs/latest/quick-start.html", "docs", 2, 12),
    ("Machine Learning", "scikit-learn Tutorials", "https://scikit-learn.org/stable/tutorial/index.html", "docs", 2, 20),
    ("Machine Learning", "Kaggle - Intro to Machine Learning", "https://www.kaggle.com/learn/intro-to-machine-learning", "course", 1, 8),
    ("Deep Learning", "PyTorch Official Tutorials", "https://pytorch.org/tutorials/", "docs", 2, 20),
    ("Generative AI & LLMs", "DeepLearning.AI Short Courses", "https://www.deeplearning.ai/short-courses/", "course", 2, 8),
    ("Docker", "Docker - Get Started", "https://docs.docker.com/get-started/", "docs", 1, 6),
    ("Kubernetes", "Kubernetes Tutorials", "https://kubernetes.io/docs/tutorials/", "docs", 2, 15),
    ("CI/CD", "GitHub Actions Quickstart", "https://docs.github.com/en/actions/quickstart", "docs", 1, 5),
    ("Terraform", "HashiCorp Terraform Tutorials", "https://developer.hashicorp.com/terraform/tutorials", "docs", 2, 10),
    ("AWS", "AWS Skill Builder - Cloud Essentials", "https://explore.skillbuilder.aws/", "course", 1, 14),
    ("Cybersecurity", "OWASP Top 10 Security Guide", "https://owasp.org/www-project-top-ten/", "docs", 1, 8),
    ("Network Security", "Cisco Networking Basics", "https://skillsforall.com/", "course", 1, 12),
    ("Data Structures & Algorithms", "NeetCode Practice Roadmap", "https://neetcode.io/roadmap", "project", 2, 30),
    ("System Design", "System Design Primer (GitHub)", "https://github.com/donnemartin/system-design-primer", "article", 2, 20),
    ("React Native", "React Native Official Docs", "https://reactnative.dev/docs/getting-started", "docs", 2, 14),
    ("Flutter", "Flutter Official Codelabs", "https://docs.flutter.dev/codelabs", "project", 1, 14),
    ("Figma", "Figma Learn - Design Basics", "https://help.figma.com/hc/en-us/categories/360002051613", "docs", 1, 8),
    ("UI/UX Design", "Google UX Design Foundations", "https://www.coursera.org/professional-certificates/google-ux-design", "course", 1, 18),
    ("Product Management", "Product School Free Resources", "https://productschool.com/resources", "article", 1, 8),
    ("Communication", "Coursera - Business & Technical Communication", "https://www.coursera.org/learn/wharton-communication-skills", "course", 1, 8),
    ("Problem Solving", "Brilliant - Logic & Analytical Thinking", "https://brilliant.org/", "course", 1, 10),
]


def _seed_demo_student(db: Session, by_name: dict[str, Skill], roles_by_title: dict[str, CareerRole]):
    demo_email = "demo@skillpath.com"
    if db.scalar(select(User).where(User.email == demo_email)):
        return

    target = roles_by_title.get("Data Analyst")
    user = User(
        email=demo_email,
        hashed_password=hash_password("Demo@12345"),
        full_name="Aarav Sharma",
        role="student",
    )
    user.profile = StudentProfile(
        education="B.E / B.Tech",
        college="National Institute of Technology",
        branch="Computer Science & Engineering",
        grad_year=2026,
        bio="Final-year CS student passionate about turning messy datasets into clear product decisions.",
        github_url="https://github.com/aarav-demo",
        linkedin_url="https://linkedin.com/in/aarav-demo",
        target_role_id=target.id if target else None,
        passport_public=True,
    )
    db.add(user)
    db.flush()

    verified_seed = [
        ("Python", 3, 92.0),
        ("SQL", 2, 78.0),
        ("Git", 2, 75.0),
        ("Statistics", 2, 70.0),
    ]
    for sname, lvl, score in verified_seed:
        sk = by_name.get(sname)
        if not sk:
            continue
        db.add(UserSkill(user_id=user.id, skill_id=sk.id, level=lvl, source="assessment", verified=True, score_pct=score))
        q_ids = [q.id for q in db.scalars(select(Question).where(Question.skill_id == sk.id)).all()[:4]]
        if q_ids:
            db.add(Attempt(
                user_id=user.id, skill_id=sk.id, question_ids=q_ids, answers={},
                score_pct=score, level_awarded=lvl, submitted_at=now(),
            ))

    for sname, lvl in [("Pandas", 2), ("Excel", 2), ("Communication", 2)]:
        sk = by_name.get(sname)
        if sk:
            db.add(UserSkill(user_id=user.id, skill_id=sk.id, level=lvl, source="resume", verified=False))

    # Add 4 consecutive days of activity so streak shows cleanly
    base = now()
    for d in range(4):
        db.add(Activity(user_id=user.id, action="quiz_submit", created_at=base - timedelta(days=d)))

    db.commit()
    if target:
        generate_roadmap(db, user.id, target, get_levels(db, user.id))


def seed(db: Session):
    # 1. Admin account
    if not db.scalar(select(User).where(User.role == "admin")):
        admin = User(
            email=settings.admin_email.lower(),
            hashed_password=hash_password(settings.admin_password),
            full_name="Platform Admin",
            role="admin",
        )
        admin.profile = StudentProfile()
        db.add(admin)
        db.commit()

    # 2. Upsert skills
    existing_skills = {s.name: s for s in db.scalars(select(Skill)).all()}
    for name, (cat, aliases, _) in SKILLS.items():
        if name not in existing_skills:
            sk = Skill(name=name, category=cat, aliases=aliases)
            db.add(sk)
            existing_skills[name] = sk
        else:
            # Refresh aliases if missing
            if not existing_skills[name].aliases and aliases:
                existing_skills[name].aliases = aliases
    db.flush()

    for name, (_, _, prereqs) in SKILLS.items():
        sk = existing_skills[name]
        if not sk.prerequisites and prereqs:
            sk.prerequisites = [existing_skills[p] for p in prereqs if p in existing_skills]

    # 3. Upsert roles
    existing_roles = {r.title: r for r in db.scalars(select(CareerRole)).all()}
    for title, (desc, demand, salary, reqs) in ROLES.items():
        if title not in existing_roles:
            role = CareerRole(title=title, description=desc, demand_score=demand, avg_salary_lpa=salary)
            for sk_name, lvl, imp in reqs:
                if sk_name in existing_skills:
                    role.requirements.append(RoleSkill(skill_id=existing_skills[sk_name].id, required_level=lvl, importance=imp))
            db.add(role)
            existing_roles[title] = role
    db.flush()

    # 4. Upsert questions (match by skill_id + text)
    existing_q_keys = {
        (q.skill_id, q.text) for q in db.scalars(select(Question)).all()
    }
    for sk_name, qs in QUESTIONS.items():
        sk = existing_skills.get(sk_name)
        if not sk:
            continue
        for text, opts, correct, diff, expl in qs:
            if (sk.id, text) not in existing_q_keys:
                db.add(Question(skill_id=sk.id, text=text, options=opts, correct_index=correct,
                                difficulty=diff, explanation=expl))
                existing_q_keys.add((sk.id, text))

    # 5. Upsert resources (match by skill_id + url)
    existing_res_keys = {
        (r.skill_id, r.url) for r in db.scalars(select(Resource)).all()
    }
    for sk_name, title, url, typ, lvl, hrs in RESOURCES:
        sk = existing_skills.get(sk_name)
        if not sk:
            continue
        if (sk.id, url) not in existing_res_keys:
            db.add(Resource(skill_id=sk.id, title=title, url=url, type=typ, level=lvl, duration_hours=hrs))
            existing_res_keys.add((sk.id, url))

    db.commit()

    # 6. Seed demo student so anyone can try the live app in 1 click
    _seed_demo_student(db, existing_skills, existing_roles)
