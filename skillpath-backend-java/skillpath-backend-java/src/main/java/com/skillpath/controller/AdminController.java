package com.skillpath.controller;

import static com.skillpath.web.Response.created;
import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.Flag;
import com.skillpath.model.Models.Question;
import com.skillpath.model.Models.Resource;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.Skill;
import com.skillpath.model.Models.User;
import com.skillpath.repo.CatalogRepo.RequirementInput;
import com.skillpath.util.Json;
import com.skillpath.util.Times;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/** Module 8: the admin panel. Every route here requires an admin login. */
public final class AdminController {
    private final AppContext app;

    public AdminController(AppContext app) {
        this.app = app;
    }

    private void get(Router r, String path, com.skillpath.web.Handler h) { r.get(path, app.auth.admin(h)); }
    private void post(Router r, String path, com.skillpath.web.Handler h) { r.post(path, app.auth.admin(h)); }
    private void put(Router r, String path, com.skillpath.web.Handler h) { r.put(path, app.auth.admin(h)); }
    private void patch(Router r, String path, com.skillpath.web.Handler h) { r.patch(path, app.auth.admin(h)); }
    private void delete(Router r, String path, com.skillpath.web.Handler h) { r.delete(path, app.auth.admin(h)); }

    public void register(Router r) {
        get(r, "/admin/skills", this::listSkills);
        post(r, "/admin/skills", this::createSkill);
        put(r, "/admin/skills/{skill_id}", this::updateSkill);
        delete(r, "/admin/skills/{skill_id}", this::deactivateSkill);

        get(r, "/admin/roles", this::listRoles);
        post(r, "/admin/roles", this::createRole);
        put(r, "/admin/roles/{role_id}", this::updateRole);
        delete(r, "/admin/roles/{role_id}", this::deactivateRole);

        get(r, "/admin/questions", this::listQuestions);
        post(r, "/admin/questions", this::createQuestion);
        post(r, "/admin/questions/bulk", this::bulkQuestions);
        put(r, "/admin/questions/{qid}", this::updateQuestion);
        delete(r, "/admin/questions/{qid}", this::deactivateQuestion);

        get(r, "/admin/resources", this::listResources);
        post(r, "/admin/resources", this::createResource);
        put(r, "/admin/resources/{rid}", this::updateResource);
        delete(r, "/admin/resources/{rid}", this::deactivateResource);

        get(r, "/admin/stats", this::stats);
        get(r, "/admin/users", this::listUsers);
        patch(r, "/admin/users/{uid}/active", this::toggleUser);

        get(r, "/admin/flags", this::listFlags);
        patch(r, "/admin/flags/{fid}", this::reviewFlag);
    }

    // ================================================================== skills
    private Map<String, Object> skillView(int id) {
        Skill s = app.catalog.skill(id).orElseThrow(() -> ApiException.notFound("Skill"));
        return Views.skill(s, app.catalog.prerequisiteIds(), app.catalog.skillsById());
    }

    private static List<String> cleanAliases(List<String> raw) {
        List<String> out = new ArrayList<>();
        for (String a : raw) if (a != null && !a.isBlank()) out.add(a.strip());
        return out;
    }

    /** Would making 'ids' the prerequisites of skillId create a loop (A needs B needs A)? */
    private boolean createsCycle(Integer skillId, List<Integer> ids) {
        if (skillId == null) return false;
        Map<Integer, List<Integer>> graph = app.catalog.prerequisiteIds();
        Deque<Integer> stack = new ArrayDeque<>(ids);
        Set<Integer> seen = new HashSet<>();
        while (!stack.isEmpty()) {
            int cur = stack.pop();
            if (cur == skillId) return true;
            if (!seen.add(cur)) continue;
            stack.addAll(graph.getOrDefault(cur, List.of()));
        }
        return false;
    }

    /** Throws the right error if the prerequisite list is not allowed; returns it without duplicates. */
    private List<Integer> checkPrerequisites(Integer skillId, List<Integer> ids) {
        List<Integer> unique = new ArrayList<>(new LinkedHashSet<>(ids));
        if ((skillId != null && unique.contains(skillId)) || createsCycle(skillId, unique)) {
            throw ApiException.badRequest("Prerequisites cannot form a loop");
        }
        for (int id : unique) {
            if (app.catalog.skill(id).isEmpty()) throw new ApiException(404, "Prerequisite skill " + id + " not found");
        }
        return unique;
    }

    private Response listSkills(Request req) {
        Map<Integer, Skill> byId = app.catalog.skillsById();
        Map<Integer, List<Integer>> prereqs = app.catalog.prerequisiteIds();
        List<Object> out = new ArrayList<>();
        for (Skill s : app.catalog.skills(false, null, null)) out.add(Views.skill(s, prereqs, byId));
        return ok(out);
    }

    private Response createSkill(Request req) {
        Validation v = new Validation(req.json());
        String name = v.string("name", 1, 100, true);
        String category = v.has("category") ? v.string("category", 0, 60, true) : "General";
        List<String> aliases = v.stringList("aliases");
        List<Integer> prereqs = v.intList("prerequisite_ids");
        boolean active = v.bool("is_active", true);
        v.check();

        if (app.catalog.skillByName(name, null).isPresent()) {
            throw ApiException.conflict("A skill with this name already exists");
        }
        List<Integer> checked = checkPrerequisites(null, prereqs);
        int id = app.db.transaction(() -> {
            int newId = app.catalog.insertSkill(name.strip(), category, cleanAliases(aliases), active);
            app.catalog.setPrerequisites(newId, checked);
            return newId;
        });
        return created(skillView(id));
    }

    private Response updateSkill(Request req) {
        int id = req.pathInt("skill_id");
        app.catalog.skill(id).orElseThrow(() -> ApiException.notFound("Skill"));
        Validation v = new Validation(req.json());
        String name = v.has("name") ? v.string("name", 1, 100, false) : null;
        String category = v.has("category") ? v.string("category", 0, 60, false) : null;
        List<String> aliases = v.has("aliases") ? v.stringList("aliases") : null;
        Boolean active = v.has("is_active") ? v.bool("is_active", true) : null;
        List<Integer> prereqs = v.has("prerequisite_ids") ? v.intList("prerequisite_ids") : null;
        v.check();

        if (name != null && app.catalog.skillByName(name, id).isPresent()) {
            throw ApiException.conflict("A skill with this name already exists");
        }
        List<Integer> checked = prereqs == null ? null : checkPrerequisites(id, prereqs);
        app.db.transaction(() -> {
            app.catalog.updateSkill(id, name == null ? null : name.strip(), category,
                    aliases == null ? null : cleanAliases(aliases), active);
            if (checked != null) app.catalog.setPrerequisites(id, checked);
        });
        return ok(skillView(id));
    }

    /** Soft delete: students' history stays, the skill just disappears from the platform. */
    private Response deactivateSkill(Request req) {
        int id = req.pathInt("skill_id");
        app.catalog.skill(id).orElseThrow(() -> ApiException.notFound("Skill"));
        app.catalog.updateSkill(id, null, null, null, false);
        return ok(Json.obj("message", "Skill deactivated"));
    }

    // ================================================================== roles
    private List<RequirementInput> parseRequirements(Validation v) {
        List<Object> items = v.list("skills", false);
        List<RequirementInput> out = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            if (!(items.get(i) instanceof Map<?, ?> m)) {
                v.error("skills", "Every item must be an object");
                continue;
            }
            @SuppressWarnings("unchecked")
            Validation item = v.child((Map<String, Object>) m, "skills", i);
            out.add(new RequirementInput(item.integer("skill_id", null, null, true, 0),
                    item.integer("required_level", 1, 3, false, 2), item.integer("importance", 1, 5, false, 3)));
        }
        return out;
    }

    private void checkRequirements(List<RequirementInput> items) {
        Set<Integer> seen = new HashSet<>();
        for (RequirementInput it : items) {
            if (app.catalog.skill(it.skillId()).isEmpty()) throw new ApiException(404, "Skill " + it.skillId() + " not found");
            if (!seen.add(it.skillId())) throw ApiException.badRequest("Same skill listed twice in a role");
        }
    }

    private Map<String, Object> roleView(int id) {
        return Views.role(app.catalog.fullRole(id).orElseThrow(() -> ApiException.notFound("Role")));
    }

    private Response listRoles(Request req) {
        List<RoleFull> roles = new ArrayList<>(app.catalog.fullRoles(false));
        roles.sort(Comparator.comparing(r -> r.role().title()));
        List<Object> out = new ArrayList<>();
        for (RoleFull r : roles) out.add(Views.role(r));
        return ok(out);
    }

    private Response createRole(Request req) {
        Validation v = new Validation(req.json());
        String title = v.string("title", 2, 120, true);
        String description = v.has("description") ? v.string("description", 0, 5000, true) : "";
        int demand = v.integer("demand_score", 0, 100, false, 50);
        Double salary = v.number("avg_salary_lpa", null, false, null);
        boolean active = v.bool("is_active", true);
        List<RequirementInput> reqs = parseRequirements(v);
        v.check();

        if (app.catalog.roleByTitle(title, null).isPresent()) {
            throw ApiException.conflict("A role with this title already exists");
        }
        checkRequirements(reqs);
        int id = app.db.transaction(() -> {
            int newId = app.catalog.insertRole(title.strip(), description, demand, salary, active);
            app.catalog.replaceRequirements(newId, reqs);
            return newId;
        });
        return created(roleView(id));
    }

    private Response updateRole(Request req) {
        int id = req.pathInt("role_id");
        app.catalog.role(id).orElseThrow(() -> ApiException.notFound("Role"));
        Validation v = new Validation(req.json());
        String title = v.has("title") ? v.string("title", 2, 120, false) : null;
        String description = v.has("description") ? v.string("description", 0, 5000, false) : null;
        Integer demand = v.has("demand_score") ? v.integer("demand_score", 0, 100, false, null) : null;
        boolean salaryGiven = v.has("avg_salary_lpa");
        Double salary = salaryGiven ? v.number("avg_salary_lpa", null, false, null) : null;
        Boolean active = v.has("is_active") ? v.bool("is_active", true) : null;
        List<RequirementInput> reqs = v.raw("skills") == null ? null : parseRequirements(v);
        v.check();

        if (title != null && app.catalog.roleByTitle(title, id).isPresent()) {
            throw ApiException.conflict("A role with this title already exists");
        }
        if (reqs != null) checkRequirements(reqs);
        app.db.transaction(() -> {
            app.catalog.updateRole(id, title == null ? null : title.strip(), description, demand, salaryGiven, salary, active);
            if (reqs != null) app.catalog.replaceRequirements(id, reqs);
        });
        return ok(roleView(id));
    }

    private Response deactivateRole(Request req) {
        int id = req.pathInt("role_id");
        app.catalog.role(id).orElseThrow(() -> ApiException.notFound("Role"));
        app.catalog.updateRole(id, null, null, null, false, null, false);
        return ok(Json.obj("message", "Role deactivated"));
    }

    // ================================================================== questions
    private static Map<String, Object> questionView(Question q) {
        return Json.obj("id", q.id(), "skill_id", q.skillId(), "skill", q.skillName(), "text", q.text(),
                "options", q.options(), "correct_index", q.correctIndex(), "difficulty", q.difficulty(),
                "explanation", q.explanation(), "is_active", q.active());
    }

    /** A fully validated question as sent by the admin. */
    private record QuestionData(int skillId, String text, List<String> options, int correct,
                                int difficulty, String explanation, boolean active) {}

    private QuestionData parseQuestion(Validation v) {
        int skillId = v.integer("skill_id", null, null, true, 0);
        String text = v.string("text", 5, 5000, true);
        if (!v.has("options") || v.raw("options") == null) v.error("options", "Field required");
        List<String> options = v.stringList("options");
        if (v.has("options") && v.raw("options") != null && options.size() < 2) v.error("options", "List should have at least 2 items");
        if (options.size() > 6) v.error("options", "List should have at most 6 items");
        int correct = v.integer("correct_index", 0, null, true, 0);
        int difficulty = v.integer("difficulty", 1, 3, false, 1);
        String explanation = v.has("explanation") ? v.string("explanation", 0, 5000, false) : "";
        boolean active = v.bool("is_active", true);
        if (options.size() >= 2 && correct >= options.size()) {
            v.error("correct_index", "Value error, correct_index must point to one of the options");
        }
        return new QuestionData(skillId, text, options, correct, difficulty, explanation == null ? "" : explanation, active);
    }

    private Response listQuestions(Request req) {
        Integer skillId = req.queryInt("skill_id", null, null, null);
        Boolean active = req.query("active") == null ? null : req.queryBool("active", true);
        List<Object> out = new ArrayList<>();
        for (Question q : app.quiz.list(skillId, active)) out.add(questionView(q));
        return ok(out);
    }

    private int insertQuestion(QuestionData d) {
        return app.quiz.insert(d.skillId(), d.text().strip(), d.options(), d.correct(), d.difficulty(),
                d.explanation(), d.active());
    }

    private Response createQuestion(Request req) {
        Validation v = new Validation(req.json());
        QuestionData d = parseQuestion(v);
        v.check();
        app.catalog.skill(d.skillId()).orElseThrow(() -> ApiException.notFound("Skill"));
        return created(questionView(app.quiz.question(insertQuestion(d)).orElseThrow()));
    }

    /** Paste many questions at once (a JSON list). All succeed or none are saved. */
    private Response bulkQuestions(Request req) {
        List<Object> items = req.jsonList();
        Validation v = new Validation(new java.util.HashMap<>());
        List<QuestionData> parsed = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            if (!(items.get(i) instanceof Map<?, ?> m)) {
                v.child(new java.util.HashMap<>(), i).error("item", "Input should be a valid dictionary");
                continue;
            }
            @SuppressWarnings("unchecked")
            Validation item = v.child((Map<String, Object>) m, i);
            parsed.add(parseQuestion(item));
        }
        v.check();
        for (QuestionData d : parsed) {
            if (app.catalog.skill(d.skillId()).isEmpty()) throw new ApiException(404, "Skill " + d.skillId() + " not found");
        }
        app.db.transaction(() -> parsed.forEach(this::insertQuestion));
        return created(Json.obj("created", parsed.size()));
    }

    private Response updateQuestion(Request req) {
        Question q = app.quiz.question(req.pathInt("qid")).orElseThrow(() -> ApiException.notFound("Question"));
        Validation v = new Validation(req.json());
        int skillId = v.has("skill_id") && v.raw("skill_id") != null ? v.integer("skill_id", null, null, true, 0) : q.skillId();
        String text = v.has("text") && v.raw("text") != null ? v.string("text", 5, 5000, true) : q.text();
        List<String> options = v.has("options") && v.raw("options") != null ? v.stringList("options") : q.options();
        if (options.size() < 2 || options.size() > 6) v.error("options", "List should have between 2 and 6 items");
        int correct = v.has("correct_index") && v.raw("correct_index") != null ? v.integer("correct_index", 0, null, true, 0) : q.correctIndex();
        int difficulty = v.has("difficulty") && v.raw("difficulty") != null ? v.integer("difficulty", 1, 3, true, 1) : q.difficulty();
        String explanation = v.has("explanation") && v.raw("explanation") != null ? v.string("explanation", 0, 5000, true) : q.explanation();
        boolean active = v.has("is_active") && v.raw("is_active") != null ? v.bool("is_active", true) : q.active();
        v.check();

        if (correct < 0 || correct >= options.size()) {
            throw ApiException.badRequest("correct_index must point to one of the options");
        }
        app.catalog.skill(skillId).orElseThrow(() -> ApiException.notFound("Skill"));
        app.quiz.update(q.id(), skillId, text.strip(), options, correct, difficulty, explanation, active);
        return ok(questionView(app.quiz.question(q.id()).orElseThrow()));
    }

    private Response deactivateQuestion(Request req) {
        Question q = app.quiz.question(req.pathInt("qid")).orElseThrow(() -> ApiException.notFound("Question"));
        app.quiz.setActive(q.id(), false);
        return ok(Json.obj("message", "Question deactivated"));
    }

    // ================================================================== learning resources
    private static final List<String> RESOURCE_TYPES = List.of("course", "video", "article", "docs", "project");

    private static Map<String, Object> resourceView(Resource r) {
        return Json.obj("id", r.id(), "skill_id", r.skillId(), "skill", r.skillName(), "title", r.title(),
                "url", r.url(), "type", r.type(), "level", r.level(), "duration_hours", r.durationHours(),
                "is_free", r.free(), "is_active", r.active());
    }

    private Response listResources(Request req) {
        List<Object> out = new ArrayList<>();
        for (Resource r : app.resources.list(req.queryInt("skill_id", null, null, null))) out.add(resourceView(r));
        return ok(out);
    }

    private Response createResource(Request req) {
        Validation v = new Validation(req.json());
        int skillId = v.integer("skill_id", null, null, true, 0);
        String title = v.string("title", 2, 200, true);
        String url = v.string("url", 5, 500, true);
        String type = v.oneOf("type", RESOURCE_TYPES, false, "course");
        int level = v.integer("level", 1, 3, false, 1);
        double hours = v.number("duration_hours", 0.0, false, 5.0);
        boolean free = v.bool("is_free", true);
        boolean active = v.bool("is_active", true);
        v.check();

        app.catalog.skill(skillId).orElseThrow(() -> ApiException.notFound("Skill"));
        int id = app.resources.insert(skillId, title, url, type, level, hours, free, active);
        return created(resourceView(app.resources.find(id).orElseThrow()));
    }

    private Response updateResource(Request req) {
        Resource r = app.resources.find(req.pathInt("rid")).orElseThrow(() -> ApiException.notFound("Resource"));
        Validation v = new Validation(req.json());
        int skillId = given(v, "skill_id") ? v.integer("skill_id", null, null, true, 0) : r.skillId();
        String title = given(v, "title") ? v.string("title", 2, 200, true) : r.title();
        String url = given(v, "url") ? v.string("url", 5, 500, true) : r.url();
        String type = given(v, "type") ? v.oneOf("type", RESOURCE_TYPES, true, r.type()) : r.type();
        int level = given(v, "level") ? v.integer("level", 1, 3, true, 1) : r.level();
        double hours = given(v, "duration_hours") ? v.number("duration_hours", 0.0, true, 5.0) : r.durationHours();
        boolean free = given(v, "is_free") ? v.bool("is_free", true) : r.free();
        boolean active = given(v, "is_active") ? v.bool("is_active", true) : r.active();
        v.check();

        app.catalog.skill(skillId).orElseThrow(() -> ApiException.notFound("Skill"));
        app.resources.update(r.id(), skillId, title, url, type, level, hours, free, active);
        return ok(resourceView(app.resources.find(r.id()).orElseThrow()));
    }

    private static boolean given(Validation v, String field) {
        return v.has(field) && v.raw(field) != null;
    }

    private Response deactivateResource(Request req) {
        Resource r = app.resources.find(req.pathInt("rid")).orElseThrow(() -> ApiException.notFound("Resource"));
        app.resources.setActive(r.id(), false);
        return ok(Json.obj("message", "Resource deactivated"));
    }

    // ================================================================== platform usage
    private Response stats(Request req) {
        LocalDateTime now = Times.now();
        Map<String, Integer> eventsByDay = new TreeMap<>();
        for (LocalDateTime t : app.users.activitySince(now.minusDays(14))) {
            eventsByDay.merge(t.toLocalDate().toString(), 1, Integer::sum);
        }
        List<Object> days = new ArrayList<>();
        eventsByDay.forEach((d, n) -> days.add(Json.obj("date", d, "events", n)));

        return ok(Json.obj(
                "users", Json.obj("total_students", app.users.countStudents(),
                        "new_last_7_days", app.users.countNewStudents(now.minusDays(7)),
                        "active_last_7_days", app.users.countActiveUsersSince(now.minusDays(7))),
                "content", Json.obj("skills", app.catalog.countActiveSkills(), "roles", app.catalog.countActiveRoles(),
                        "questions", app.quiz.countActive(), "resources", app.resources.countActive()),
                "usage", Json.obj("resumes_uploaded", app.resumes.count(),
                        "quizzes_completed", app.stats.completedQuizzes(),
                        "average_quiz_score", Json.round1(app.stats.averageQuizScore())),
                "moderation", Json.obj("pending_flags", app.flags.countPending()),
                "top_target_roles", app.stats.topTargetRoles(),
                "most_taken_quizzes", app.stats.mostTakenQuizzes(),
                "activity_last_14_days", days));
    }

    private Response listUsers(Request req) {
        List<Object> out = new ArrayList<>();
        for (User u : app.users.latest(200)) {
            out.add(Json.obj("id", u.id(), "email", u.email(), "full_name", u.fullName(), "role", u.role(),
                    "is_active", u.active(), "created_at", u.createdAt(), "last_login", u.lastLogin()));
        }
        return ok(out);
    }

    private Response toggleUser(Request req) {
        if (req.query("active") == null) throw com.skillpath.web.Validation.queryError("active", "Field required");
        boolean active = req.queryBool("active", true);
        User user = app.users.findById(req.pathInt("uid")).orElseThrow(() -> ApiException.notFound("User"));
        if (user.id() == req.user.id()) throw ApiException.badRequest("You cannot disable your own account");
        app.users.setActive(user.id(), active);
        return ok(Json.obj("id", user.id(), "is_active", active));
    }

    // ================================================================== flagged content review
    private Response listFlags(Request req) {
        String status = req.query("status") == null ? "pending" : req.query("status");
        List<Object> out = new ArrayList<>();
        for (Flag f : app.flags.byStatus(status)) {
            String preview = null;
            if (f.contentType().equals("question")) {
                preview = app.quiz.question(f.contentId()).map(Question::text).orElse(null);
            } else {
                preview = app.resources.find(f.contentId()).map(x -> x.title() + " (" + x.url() + ")").orElse(null);
            }
            String reporter = app.users.findById(f.reporterId()).map(User::email).orElse(null);
            out.add(Json.obj("id", f.id(), "content_type", f.contentType(), "content_id", f.contentId(),
                    "content_preview", preview, "reason", f.reason(), "status", f.status(),
                    "reported_by", reporter, "created_at", f.createdAt()));
        }
        return ok(out);
    }

    private Response reviewFlag(Request req) {
        Validation v = new Validation(req.json());
        String action = v.oneOf("action", List.of("dismiss", "remove_content"), true, null);
        String note = v.string("note", 0, 2000, false);
        v.check();

        Flag flag = app.flags.find(req.pathInt("fid")).orElseThrow(() -> ApiException.notFound("Flag"));
        if (!flag.status().equals("pending")) throw ApiException.badRequest("Flag already reviewed");

        String newStatus = action.equals("dismiss") ? "dismissed" : "removed";
        app.db.transaction(() -> {
            if (action.equals("remove_content")) {
                if (flag.contentType().equals("question")) app.quiz.setActive(flag.contentId(), false);
                else app.resources.setActive(flag.contentId(), false);
            }
            // close every pending flag about the same content in one go
            app.flags.resolvePendingFor(flag.contentType(), flag.contentId(), newStatus, note);
        });
        return ok(Json.obj("id", flag.id(), "status", newStatus));
    }
}
