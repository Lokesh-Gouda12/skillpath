package com.skillpath.controller;

import static com.skillpath.web.Response.created;
import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.Profile;
import com.skillpath.model.Models.Role;
import com.skillpath.model.Models.User;
import com.skillpath.model.Models.UserSkill;
import com.skillpath.util.Json;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Module 1: the student's profile and skills. */
public final class ProfileController {
    private static final int FIELD_COUNT = 8; // profile fields counted for "completion %"

    private final AppContext app;

    public ProfileController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.get("/profile", app.auth.user(req -> ok(view(req.user))));
        r.put("/profile", app.auth.user(this::update));
        r.get("/profile/skills", app.auth.user(req -> ok(Views.userSkills(app.userSkills.forUser(req.user.id())))));
        r.post("/profile/skills", app.auth.user(this::addSkill));
        r.delete("/profile/skills/{skill_id}", app.auth.user(this::removeSkill));
    }

    private Map<String, Object> view(User user) {
        Profile p = app.users.profileOf(user.id());
        List<UserSkill> skills = app.userSkills.forUser(user.id());

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("education", p.education());
        data.put("college", p.college());
        data.put("branch", p.branch());
        data.put("grad_year", p.gradYear());
        data.put("bio", p.bio());
        data.put("github_url", p.githubUrl());
        data.put("linkedin_url", p.linkedinUrl());
        data.put("target_role_id", p.targetRoleId());

        int filled = 0;
        for (Object value : data.values()) {
            if (value != null && !value.equals("")) filled++;
        }
        if (!skills.isEmpty()) filled++;

        String targetRole = p.targetRoleId() == null ? null
                : app.catalog.role(p.targetRoleId()).map(Role::title).orElse(null);

        return Json.obj("user", Views.user(user), "profile", data, "target_role", targetRole,
                "passport_slug", p.passportSlug(), "passport_public", p.passportPublic(),
                "completion_percent", (int) Math.rint(100.0 * filled / (FIELD_COUNT + 1)),
                "skills", Views.userSkills(skills));
    }

    private Response update(Request req) {
        Validation v = new Validation(req.json());
        Map<String, Object> changes = new LinkedHashMap<>(); // database column -> new value

        putString(v, changes, "education", 100);
        putString(v, changes, "college", 150);
        putString(v, changes, "branch", 100);
        putString(v, changes, "bio", 1000);
        putString(v, changes, "github_url", 255);
        putString(v, changes, "linkedin_url", 255);
        if (v.has("grad_year")) changes.put("grad_year", v.integer("grad_year", 1990, 2100, false, null));
        if (v.has("target_role_id")) changes.put("target_role_id", v.integer("target_role_id", null, null, false, null));
        v.check();

        Integer roleId = (Integer) changes.get("target_role_id");
        if (roleId != null) {
            Role role = app.catalog.role(roleId).orElseThrow(() -> ApiException.notFound("Role"));
            if (!role.active()) throw ApiException.badRequest("This role is not available");
        }

        app.users.updateProfile(req.user.id(), changes);
        app.users.log(req.user.id(), "update_profile");
        return ok(view(req.user));
    }

    private static void putString(Validation v, Map<String, Object> changes, String field, int max) {
        if (v.has(field)) changes.put(field, v.string(field, 0, max, false));
    }

    /** Self-declare a skill. Verified skills can only change by retaking the test. */
    private Response addSkill(Request req) {
        Validation v = new Validation(req.json());
        int skillId = v.integer("skill_id", null, null, true, 0);
        int level = v.integer("level", 1, 3, true, 1);
        v.check();

        app.catalog.skill(skillId).orElseThrow(() -> ApiException.notFound("Skill"));
        UserSkill existing = app.userSkills.find(req.user.id(), skillId).orElse(null);
        if (existing != null && existing.verified()) {
            throw ApiException.badRequest("This skill is verified by an assessment. Retake the quiz to change it.");
        }
        app.userSkills.saveSelfDeclared(req.user.id(), skillId, level);
        app.users.log(req.user.id(), "add_skill");
        return created(Views.userSkills(app.userSkills.forUser(req.user.id())));
    }

    private Response removeSkill(Request req) {
        if (!app.userSkills.delete(req.user.id(), req.pathInt("skill_id"))) {
            throw new ApiException(404, "Skill not in your profile");
        }
        return ok(Json.obj("message", "Removed"));
    }
}
