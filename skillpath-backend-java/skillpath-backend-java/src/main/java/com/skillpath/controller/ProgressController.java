package com.skillpath.controller;

import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.Attempt;
import com.skillpath.model.Models.Profile;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.User;
import com.skillpath.model.Models.UserSkill;
import com.skillpath.service.Engine;
import com.skillpath.util.Json;
import com.skillpath.util.Times;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/** Module 7: progress dashboard and the shareable Skill Passport. */
public final class ProgressController {
    private final AppContext app;

    public ProgressController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.get("/progress/dashboard", app.auth.user(this::dashboard));
        r.get("/progress/passport", app.auth.user(this::myPassport));
        r.put("/progress/passport/visibility", app.auth.user(this::setVisibility));
        r.get("/public/passport/{slug}", this::publicPassport); // no login needed: recruiters open this
    }

    private RoleFull targetRole(Profile p) {
        return p.targetRoleId() == null ? null : app.catalog.fullRole(p.targetRoleId()).orElse(null);
    }

    // ================================================================== dashboard
    private Response dashboard(Request req) {
        int userId = req.user.id();
        List<UserSkill> skills = app.userSkills.forUser(userId);
        Map<Integer, Integer> levels = app.userSkills.levels(userId);
        RoleFull role = targetRole(app.users.profileOf(userId));

        Map<String, List<Integer>> byCategory = new TreeMap<>();
        int levelSum = 0, verified = 0;
        for (UserSkill s : skills) {
            byCategory.computeIfAbsent(s.category(), k -> new ArrayList<>()).add(s.level());
            levelSum += s.level();
            if (s.verified()) verified++;
        }

        Double readiness = null;
        Object roadmap = null, nextStep = null;
        if (role != null) {
            readiness = Engine.match(role, levels);
            Map<String, Object> view = app.roadmapService.view(userId, role);
            roadmap = Json.obj("total_items", view.get("total_items"), "completed_items", view.get("completed_items"),
                    "completion_percent", view.get("completion_percent"), "remaining_hours", view.get("remaining_hours"));
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> items = (List<Map<String, Object>>) view.get("items");
            for (Map<String, Object> item : items) {
                if (!"done".equals(item.get("status"))) { nextStep = item; break; }
            }
        }

        List<Object> breakdown = new ArrayList<>();
        byCategory.forEach((category, list) -> {
            int sum = list.stream().mapToInt(Integer::intValue).sum();
            breakdown.add(Json.obj("category", category, "skills", list.size(),
                    "avg_level", Json.round2((double) sum / list.size())));
        });

        List<Object> recent = new ArrayList<>();
        for (Attempt a : app.quiz.submitted(userId, 5)) {
            recent.add(Json.obj("skill", a.skillName(), "score_percent", a.scorePct(),
                    "level", Engine.levelLabel(a.levelAwarded() == null ? 0 : a.levelAwarded()),
                    "submitted_at", a.submittedAt()));
        }

        return ok(Json.obj(
                "name", req.user.fullName(),
                "target_role", role == null ? null : role.role().title(),
                "readiness_score", readiness, // the single headline number
                "skills_total", skills.size(), "skills_verified", verified,
                "average_level", skills.isEmpty() ? (Object) 0 : Json.round2((double) levelSum / skills.size()),
                "streak_days", streakDays(userId),
                "roadmap", roadmap, "next_step", nextStep,
                "category_breakdown", breakdown, "recent_attempts", recent));
    }

    /** How many days in a row (ending today or yesterday) the student did something. */
    private int streakDays(int userId) {
        Set<LocalDate> days = app.users.activityDays(userId, Times.now().minusDays(400));
        LocalDate d = Times.now().toLocalDate();
        if (!days.contains(d)) d = d.minusDays(1); // the streak stays alive until the day ends
        int count = 0;
        while (days.contains(d)) {
            count++;
            d = d.minusDays(1);
        }
        return count;
    }

    // ================================================================== passport
    private Map<String, Object> passport(User user) {
        Profile p = app.users.profileOf(user.id());
        RoleFull role = targetRole(p);
        List<UserSkill> verified = app.userSkills.verifiedForUser(user.id());
        long quizzes = app.quiz.countSubmittedBy(user.id());
        long stepsDone = app.roadmap.countDone(user.id());

        List<String> badges = new ArrayList<>();
        if (quizzes > 0) badges.add("First Assessment");
        if (verified.size() >= 5) badges.add("5 Verified Skills");
        if (verified.stream().anyMatch(s -> s.level() == 3)) badges.add("Advanced Expert");
        if (stepsDone >= 5) badges.add("Roadmap Achiever");

        List<Object> skills = new ArrayList<>();
        for (UserSkill s : verified) {
            skills.add(Json.obj("skill", s.skillName(), "category", s.category(),
                    "level", Engine.levelLabel(s.level()), "score_percent", s.scorePct(), "verified_on", s.updatedAt()));
        }

        return Json.obj("name", user.fullName(), "college", p.college(), "branch", p.branch(),
                "grad_year", p.gradYear(), "github_url", p.githubUrl(), "linkedin_url", p.linkedinUrl(),
                "target_role", role == null ? null : role.role().title(),
                "readiness_score", role == null ? null : Engine.match(role, app.userSkills.levels(user.id())),
                "verified_skills", skills, "assessments_taken", quizzes, "roadmap_steps_completed", stepsDone,
                "badges", badges);
    }

    /** Only skills verified by a TEST appear, so the passport is trustworthy proof. */
    private Response myPassport(Request req) {
        Profile p = app.users.profileOf(req.user.id());
        Map<String, Object> data = passport(req.user);
        data.put("is_public", p.passportPublic());
        data.put("public_url_path", "/public/passport/" + p.passportSlug());
        return ok(data);
    }

    private Response setVisibility(Request req) {
        Map<String, Object> body = req.json();
        Validation v = new Validation(body);
        if (!(body.get("public") instanceof Boolean)) v.error("public", body.containsKey("public")
                ? "Input should be a valid boolean" : "Field required");
        v.check();

        boolean value = (Boolean) body.get("public");
        Profile p = app.users.profileOf(req.user.id());
        app.users.setPassportPublic(req.user.id(), value);
        return ok(Json.obj("is_public", value, "public_url_path", "/public/passport/" + p.passportSlug()));
    }

    private Response publicPassport(Request req) {
        Profile p = app.users.publicProfileBySlug(req.pathString("slug"))
                .orElseThrow(() -> new ApiException(404, "Passport not found or not public"));
        User owner = app.users.findById(p.userId()).orElseThrow(() -> new ApiException(404, "Passport not found or not public"));
        return ok(passport(owner));
    }
}
