package com.skillpath.seed;

import com.skillpath.controller.AppContext;
import com.skillpath.model.Models.Skill;
import com.skillpath.repo.CatalogRepo.RequirementInput;
import com.skillpath.util.Passwords;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Starter data so the platform works on first run: the admin account, skills, career roles,
 * quiz questions and learning links. Everything can be edited later from the admin panel.
 * (Set SEED_JAVA_EXTRAS=false to leave out the extra Java skill content.)
 */
public final class Seeder {
    private Seeder() {}

    private record SkillSeed(String name, String category, List<String> aliases, List<String> prereqs) {}
    private record ReqSeed(String skill, int level, int importance) {}
    private record RoleSeed(String title, String description, int demand, double salary, List<ReqSeed> reqs) {}
    private record QuestionSeed(String skill, String text, List<String> options, int correct, int difficulty, String why) {}
    private record ResourceSeed(String skill, String title, String url, String type, int level, double hours) {}

    private static SkillSeed skill(String name, String category, List<String> aliases, String... prereqs) {
        return new SkillSeed(name, category, aliases, List.of(prereqs));
    }

    private static ReqSeed req(String skill, int level, int importance) { return new ReqSeed(skill, level, importance); }

    private static QuestionSeed q(String skill, String text, List<String> options, int correct, int difficulty, String why) {
        return new QuestionSeed(skill, text, options, correct, difficulty, why);
    }

    public static void run(AppContext app) {
        if (app.users.findAdmin().isEmpty()) {
            app.users.createUser(app.config.adminEmail, Passwords.hash(app.config.adminPassword),
                    "Platform Admin", "admin");
            System.out.println("Created admin account: " + app.config.adminEmail);
        }
        if (!app.catalog.isEmpty()) return; // catalog already seeded

        boolean javaExtras = !"false".equalsIgnoreCase(app.config.get("SEED_JAVA_EXTRAS", "true"));
        app.db.transaction(() -> seedCatalog(app, javaExtras));
        System.out.println("Loaded starter skills, roles, questions and resources.");
    }

    private static void seedCatalog(AppContext app, boolean javaExtras) {
        // ---------------- skills (inserted first, prerequisites linked afterwards)
        Map<String, Integer> ids = new LinkedHashMap<>();
        List<SkillSeed> skills = skills(javaExtras);
        for (SkillSeed s : skills) {
            ids.put(s.name(), app.catalog.insertSkill(s.name(), s.category(), s.aliases(), true));
        }
        for (SkillSeed s : skills) {
            List<Integer> prereqIds = new ArrayList<>();
            for (String p : s.prereqs()) prereqIds.add(ids.get(p));
            if (!prereqIds.isEmpty()) app.catalog.setPrerequisites(ids.get(s.name()), prereqIds);
        }

        // ---------------- roles
        for (RoleSeed r : roles(javaExtras)) {
            int roleId = app.catalog.insertRole(r.title(), r.description(), r.demand(), r.salary(), true);
            List<RequirementInput> reqs = new ArrayList<>();
            for (ReqSeed q : r.reqs()) reqs.add(new RequirementInput(ids.get(q.skill()), q.level(), q.importance()));
            app.catalog.replaceRequirements(roleId, reqs);
        }

        // ---------------- questions and resources
        for (QuestionSeed q : questions(javaExtras)) {
            app.quiz.insert(ids.get(q.skill()), q.text(), q.options(), q.correct(), q.difficulty(), q.why(), true);
        }
        for (ResourceSeed r : resources(javaExtras)) {
            app.resources.insert(ids.get(r.skill()), r.title(), r.url(), r.type(), r.level(), r.hours(), true, true);
        }
    }

    // ================================================================== data
    private static List<SkillSeed> skills(boolean javaExtras) {
        List<String> javaAliases = javaExtras
                ? List.of("core java", "jdk", "jvm", "spring boot", "spring", "servlets", "jsp", "jdbc")
                : List.of("core java");
        return List.of(
            skill("Python", "Programming", List.of("py", "python3")),
            skill("Java", "Programming", javaAliases),
            skill("JavaScript", "Programming", List.of("js", "es6", "ecmascript")),
            skill("TypeScript", "Programming", List.of("ts"), "JavaScript"),
            skill("Data Structures & Algorithms", "Computer Science", List.of("dsa", "data structures", "algorithms")),
            skill("SQL", "Databases", List.of("mysql", "sqlite", "t-sql")),
            skill("PostgreSQL", "Databases", List.of("postgres"), "SQL"),
            skill("MongoDB", "Databases", List.of("mongo", "nosql")),
            skill("HTML", "Web", List.of("html5")),
            skill("CSS", "Web", List.of("css3", "tailwind", "bootstrap"), "HTML"),
            skill("React", "Web", List.of("react.js", "reactjs"), "JavaScript", "HTML", "CSS"),
            skill("Node.js", "Web", List.of("node", "nodejs", "express"), "JavaScript"),
            skill("REST APIs", "Web", List.of("rest api", "restful", "api development")),
            skill("Django", "Web", List.of("flask", "fastapi"), "Python"),
            skill("Git", "Tools", List.of("github", "gitlab", "version control")),
            skill("Linux", "Tools", List.of("ubuntu", "bash", "shell scripting")),
            skill("Excel", "Data", List.of("microsoft excel", "spreadsheets", "advanced excel")),
            skill("Statistics", "Data", List.of("statistical analysis", "probability")),
            skill("Pandas", "Data", List.of(), "Python"),
            skill("NumPy", "Data", List.of(), "Python"),
            skill("Data Visualization", "Data", List.of("matplotlib", "seaborn", "tableau", "data visualisation"), "Pandas"),
            skill("Power BI", "Data", List.of("powerbi", "dax"), "Excel"),
            skill("Machine Learning", "AI / ML", List.of("ml", "scikit-learn", "sklearn"), "Python", "Statistics"),
            skill("Deep Learning", "AI / ML", List.of("neural networks", "tensorflow", "pytorch", "keras"), "Machine Learning"),
            skill("Docker", "DevOps", List.of("containers", "containerization"), "Linux"),
            skill("Kubernetes", "DevOps", List.of("k8s"), "Docker"),
            skill("CI/CD", "DevOps", List.of("jenkins", "github actions", "continuous integration"), "Git"),
            skill("AWS", "Cloud", List.of("amazon web services", "ec2", "s3"), "Linux"),
            skill("Communication", "Soft Skills", List.of("presentation skills", "public speaking")),
            skill("Problem Solving", "Soft Skills", List.of("analytical thinking", "critical thinking")));
    }

    private static List<RoleSeed> roles(boolean javaExtras) {
        List<RoleSeed> roles = new ArrayList<>(List.of(
            new RoleSeed("Data Analyst", "Turn raw data into insights and dashboards that drive business decisions.", 85, 6.5,
                List.of(req("SQL", 3, 5), req("Excel", 3, 4), req("Python", 2, 4), req("Pandas", 2, 4),
                        req("Statistics", 2, 4), req("Data Visualization", 2, 4), req("Power BI", 2, 3), req("Communication", 2, 3))),
            new RoleSeed("Backend Developer", "Build servers, APIs and databases that power applications.", 88, 8.0,
                List.of(req("Python", 3, 5), req("REST APIs", 3, 5), req("SQL", 2, 4), req("Git", 2, 4),
                        req("PostgreSQL", 2, 3), req("Docker", 2, 3), req("Data Structures & Algorithms", 2, 3),
                        req("Linux", 2, 2), req("Django", 2, 3))),
            new RoleSeed("Frontend Developer", "Create fast, beautiful and accessible user interfaces.", 82, 7.0,
                List.of(req("HTML", 3, 5), req("CSS", 3, 5), req("JavaScript", 3, 5), req("React", 3, 5),
                        req("TypeScript", 2, 3), req("Git", 2, 3), req("REST APIs", 2, 3))),
            new RoleSeed("Full Stack Developer", "Own features end to end, from database to user interface.", 90, 9.0,
                List.of(req("JavaScript", 3, 5), req("React", 2, 4), req("Node.js", 2, 4), req("SQL", 2, 3),
                        req("MongoDB", 2, 3), req("REST APIs", 2, 4), req("Git", 2, 3), req("HTML", 2, 3), req("CSS", 2, 3))),
            new RoleSeed("Machine Learning Engineer", "Design, train and deploy machine learning models.", 92, 11.0,
                List.of(req("Python", 3, 5), req("Machine Learning", 3, 5), req("Statistics", 3, 4), req("Pandas", 2, 4),
                        req("NumPy", 2, 3), req("Deep Learning", 2, 4), req("SQL", 2, 3),
                        req("Data Structures & Algorithms", 2, 2), req("Git", 2, 2))),
            new RoleSeed("DevOps Engineer", "Automate building, testing, deploying and running software at scale.", 86, 10.0,
                List.of(req("Linux", 3, 5), req("Docker", 3, 5), req("CI/CD", 3, 5), req("Git", 2, 4),
                        req("Kubernetes", 2, 4), req("AWS", 2, 4), req("Python", 2, 3)))));
        if (javaExtras) {
            roles.add(new RoleSeed("Java Developer", "Build reliable server-side applications and services with Java.", 89, 9.5,
                List.of(req("Java", 3, 5), req("Data Structures & Algorithms", 2, 4), req("SQL", 2, 4),
                        req("REST APIs", 2, 4), req("Git", 2, 3), req("PostgreSQL", 2, 3), req("Linux", 1, 2))));
        }
        return roles;
    }

    private static List<QuestionSeed> questions(boolean javaExtras) {
        List<QuestionSeed> list = new ArrayList<>(List.of(
            q("Python", "What is the output type of print(type([]))?", List.of("<class 'list'>", "<class 'tuple'>", "<class 'array'>", "<class 'dict'>"), 0, 1, "[] creates a list."),
            q("Python", "Which keyword defines a function in Python?", List.of("func", "define", "def", "function"), 2, 1, "Functions start with def."),
            q("Python", "What does len({'a': 1, 'b': 2}) return?", List.of("1", "2", "3", "Error"), 1, 1, "A dict with two keys has length 2."),
            q("Python", "Which of these data types is immutable?", List.of("list", "dict", "set", "tuple"), 3, 2, "Tuples cannot be changed after creation."),
            q("Python", "What does [x*x for x in range(4)] produce?", List.of("[0, 1, 4, 9]", "[1, 4, 9, 16]", "[0, 1, 2, 3]", "[0, 2, 4, 6]"), 0, 2, "range(4) is 0..3, each squared."),
            q("Python", "What does a decorator such as @my_decorator do?", List.of("Wraps a function to extend its behaviour", "Declares a private variable", "Imports a module", "Creates a class"), 0, 3, "Decorators take a function and return an enhanced function."),

            q("SQL", "Which clause filters rows AFTER aggregation with GROUP BY?", List.of("WHERE", "HAVING", "ORDER BY", "LIMIT"), 1, 2, "HAVING filters groups; WHERE filters rows before grouping."),
            q("SQL", "Which statement is used to read data from a table?", List.of("SELECT", "INSERT", "UPDATE", "FETCHROW"), 0, 1, "SELECT retrieves rows."),
            q("SQL", "Which JOIN returns all rows from the left table plus matching rows from the right?", List.of("INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"), 1, 2, "LEFT JOIN keeps every left row."),
            q("SQL", "What does a PRIMARY KEY guarantee?", List.of("Unique, non-null identification of each row", "Faster inserts only", "Encrypted data", "Allowed duplicates"), 0, 2, "Primary keys uniquely identify rows."),
            q("SQL", "Which function counts the number of rows?", List.of("SUM(*)", "COUNT(*)", "TOTAL(*)", "ROWS(*)"), 1, 1, "COUNT(*) counts rows."),

            q("JavaScript", "Which keyword declares a block-scoped variable that can be reassigned?", List.of("var", "let", "const", "static"), 1, 1, "let is block scoped and reassignable."),
            q("JavaScript", "What does typeof null return?", List.of("'null'", "'undefined'", "'object'", "'number'"), 2, 2, "A long-standing quirk of JavaScript."),
            q("JavaScript", "Which array method returns a NEW array by transforming every element?", List.of("forEach", "map", "push", "splice"), 1, 1, "map returns a new array."),
            q("JavaScript", "What does === check?", List.of("Value only", "Value and type", "Reference only", "Type only"), 1, 1, "Strict equality checks both."),
            q("JavaScript", "What is a Promise?", List.of("An object representing the eventual result of an async operation", "A loop type", "A CSS feature", "A kind of variable scope"), 0, 3, "Promises model async completion or failure."),

            q("HTML", "Which tag defines the largest heading?", List.of("<h6>", "<head>", "<h1>", "<header>"), 2, 1, "h1 is the top-level heading."),
            q("HTML", "Which attribute provides alternative text for an image?", List.of("title", "alt", "src", "name"), 1, 1, "alt helps accessibility and SEO."),
            q("HTML", "Which element is the semantic container for navigation links?", List.of("<div>", "<nav>", "<section>", "<span>"), 1, 2, "<nav> describes navigation."),

            q("CSS", "Which property changes the text colour?", List.of("font-color", "text-color", "color", "foreground"), 2, 1, "color sets text colour."),
            q("CSS", "Which declaration turns an element into a flex container?", List.of("display: flex", "flex: container", "position: flex", "layout: flex"), 0, 1, "display: flex enables flexbox."),
            q("CSS", "Which unit is relative to the root element's font size?", List.of("em", "rem", "px", "vh"), 1, 2, "rem = root em."),

            q("Git", "Which command records staged changes as a commit?", List.of("git push", "git commit", "git add", "git pull"), 1, 1, "git commit saves a snapshot."),
            q("Git", "Which command downloads a copy of a remote repository?", List.of("git clone", "git fork", "git init", "git fetch-all"), 0, 1, "git clone copies a repo."),
            q("Git", "What does git stash do?", List.of("Temporarily shelves uncommitted changes", "Deletes the repository", "Creates a new remote", "Pushes to main"), 0, 2, "Stash saves work in progress."),
            q("Git", "Which command merges another branch into the current one?", List.of("git join", "git merge", "git combine", "git attach"), 1, 1, "git merge integrates branches.")));

        if (javaExtras) {
            list.addAll(List.of(
                q("Java", "Which keyword is used to create a subclass in Java?", List.of("implements", "extends", "inherits", "super"), 1, 1, "extends makes a class inherit from another class."),
                q("Java", "What is the entry point of a standalone Java program?", List.of("public static void main(String[] args)", "void start()", "public void run()", "static main()"), 0, 1, "The JVM starts the program by calling main."),
                q("Java", "Which collection does NOT allow duplicate elements?", List.of("ArrayList", "LinkedList", "HashSet", "Vector"), 2, 1, "A Set stores only unique elements."),
                q("Java", "What does the 'final' keyword do on a variable?", List.of("Makes it impossible to reassign after it is set", "Makes it static", "Makes it private", "Deletes it after use"), 0, 1, "A final variable can be assigned only once."),
                q("Java", "What does the JVM's garbage collector do?", List.of("Frees memory of objects that are no longer referenced", "Compiles Java source to bytecode", "Formats the source code", "Encrypts class files"), 0, 1, "It reclaims memory automatically."),
                q("Java", "Which kind of exception must be declared or caught at compile time?", List.of("Checked exception", "RuntimeException", "Error", "NullPointerException"), 0, 2, "The compiler verifies checked exceptions."),
                q("Java", "How do == and equals() differ for Strings?", List.of("== compares references, equals() compares content", "They are always identical", "== compares content, equals() compares references", "equals() only works on numbers"), 0, 2, "Use equals() to compare the text of two Strings."),
                q("Java", "Which interface lets a class be run as the task of a new Thread?", List.of("Runnable", "Comparable", "Serializable", "Cloneable"), 0, 2, "Thread executes the run() method of a Runnable."),
                q("Java", "Which statement about the 'volatile' keyword is correct?", List.of("It guarantees visibility of changes across threads", "It makes a variable constant", "It prevents inheritance", "It speeds up all loops"), 0, 3, "volatile makes writes visible to other threads (it does not make compound actions atomic)."),
                q("Java", "What is the average time complexity of HashMap.get()?", List.of("O(1)", "O(n)", "O(log n)", "O(n log n)"), 0, 3, "Hashing gives constant-time lookups on average.")));
        }
        return list;
    }

    private static List<ResourceSeed> resources(boolean javaExtras) {
        List<ResourceSeed> list = new ArrayList<>(List.of(
            new ResourceSeed("Python", "Official Python Tutorial", "https://docs.python.org/3/tutorial/", "docs", 1, 10),
            new ResourceSeed("Python", "freeCodeCamp - Scientific Computing with Python", "https://www.freecodecamp.org/learn/scientific-computing-with-python/", "course", 2, 30),
            new ResourceSeed("SQL", "SQLBolt - Learn SQL with interactive lessons", "https://sqlbolt.com/", "course", 1, 6),
            new ResourceSeed("PostgreSQL", "PostgreSQL Tutorial", "https://www.postgresqltutorial.com/", "article", 2, 12),
            new ResourceSeed("JavaScript", "MDN - JavaScript Guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", "docs", 1, 20),
            new ResourceSeed("HTML", "MDN - Learn HTML", "https://developer.mozilla.org/en-US/docs/Learn/HTML", "course", 1, 10),
            new ResourceSeed("CSS", "MDN - Learn CSS", "https://developer.mozilla.org/en-US/docs/Learn/CSS", "course", 1, 12),
            new ResourceSeed("React", "React - Official Learn Guide", "https://react.dev/learn", "docs", 1, 15),
            new ResourceSeed("Git", "Pro Git Book", "https://git-scm.com/book/en/v2", "docs", 1, 8),
            new ResourceSeed("Pandas", "Pandas - Getting Started", "https://pandas.pydata.org/docs/getting_started/index.html", "docs", 1, 8),
            new ResourceSeed("Machine Learning", "scikit-learn Tutorials", "https://scikit-learn.org/stable/tutorial/index.html", "docs", 2, 20),
            new ResourceSeed("Docker", "Docker - Get Started", "https://docs.docker.com/get-started/", "docs", 1, 6),
            new ResourceSeed("Kubernetes", "Kubernetes Tutorials", "https://kubernetes.io/docs/tutorials/", "docs", 2, 15),
            new ResourceSeed("Django", "FastAPI Tutorial (Python web APIs)", "https://fastapi.tiangolo.com/tutorial/", "docs", 2, 10),
            new ResourceSeed("REST APIs", "MDN - Server-side web programming", "https://developer.mozilla.org/en-US/docs/Learn/Server-side", "course", 1, 12)));
        if (javaExtras) {
            list.add(new ResourceSeed("Java", "The Java Tutorials (Oracle)", "https://docs.oracle.com/javase/tutorial/", "docs", 1, 25));
            list.add(new ResourceSeed("Java", "Dev.java - Learn Java", "https://dev.java/learn/", "course", 2, 30));
        }
        return list;
    }
}
