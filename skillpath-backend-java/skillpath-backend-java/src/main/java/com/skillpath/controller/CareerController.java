package com.skillpath.controller;

import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.Skill;
import com.skillpath.service.Engine;
import com.skillpath.util.Json;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Modules 4 and 5: career recommendations, skill-gap analysis and the what-if simulator. */
public final class CareerController {
    private final AppContext app;

    public CareerController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        // fixed words first, then the {role_id} routes, so "/careers/roles" is not read as a role id
        r.get("/careers/skills", app.auth.user(this::skills));
        r.get("/careers/roles", app.auth.user(this::roles));
        r.get("/careers/recommendations", app.auth.user(this::recommendations));
        r.get("/careers/{role_id}", app.auth.user(this::roleDetail));
        r.get("/careers/{role_id}/gap", app.auth.user(this::gap));
        r.post("/careers/{role_id}/what-if", app.auth.user(this::whatIf));
    }

    private RoleFull role(int id) {
        return app.catalog.fullRole(id).orElseThrow(() -> ApiException.notFound("Role"));
    }

    private Response skills(Request req) {
        String q = req.query("q");
        String category = req.query("category");
        Map<Integer, Skill> byId = app.catalog.skillsById();
        Map<Integer, List<Integer>> prereqs = app.catalog.prerequisiteIds();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Skill s : app.catalog.skills(true, q, category)) out.add(Views.skill(s, prereqs, byId));
        return ok(out);
    }

    private Response roles(Request req) {
        List<RoleFull> roles = new ArrayList<>(app.catalog.fullRoles(true));
        roles.sort(Comparator.comparing(r -> r.role().title()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (RoleFull r : roles) out.add(Views.role(r));
        return ok(out);
    }

    /** Ranks every role by importance-weighted skill match. */
    private Response recommendations(Request req) {
        int limit = req.queryInt("limit", 5, 1, 20);
        Map<Integer, Integer> levels = app.userSkills.levels(req.user.id());
        app.users.log(req.user.id(), "view_recommendations");
        return ok(Json.obj("has_skills", !levels.isEmpty(), "engine", "java",
                "recommendations", Engine.recommend(app.catalog.fullRoles(true), levels, limit)));
    }

    private Response roleDetail(Request req) {
        return ok(Views.role(role(req.pathInt("role_id"))));
    }

    /** Required vs current level for every skill of the role. */
    private Response gap(Request req) {
        RoleFull role = role(req.pathInt("role_id"));
        app.users.log(req.user.id(), "gap_analysis");
        Map<String, Object> result = Engine.gap(role, app.userSkills.levels(req.user.id()));
        result.put("engine", "java");
        return ok(result);
    }

    /** "If I learn X and Y, how much closer am I to this role?" */
    private Response whatIf(Request req) {
        RoleFull role = role(req.pathInt("role_id"));
        Validation v = new Validation(req.json());
        List<Object> items = v.list("skills", true);
        Map<Integer, Integer> planned = new HashMap<>();
        for (int i = 0; i < items.size(); i++) {
            if (!(items.get(i) instanceof Map<?, ?> m)) {
                v.error("skills", "Every item must be an object");
                continue;
            }
            @SuppressWarnings("unchecked")
            Validation item = v.child((Map<String, Object>) m, "skills", i);
            int skillId = item.integer("skill_id", null, null, true, 0);
            int level = item.integer("level", 1, 3, true, 1);
            planned.merge(skillId, level, Math::max);
        }
        v.check();

        Map<Integer, Integer> before = app.userSkills.levels(req.user.id());
        Map<Integer, Integer> after = new HashMap<>(before);
        planned.forEach((skillId, level) -> after.merge(skillId, level, Math::max));

        double b = Engine.match(role, before);
        double a = Engine.match(role, after);
        return ok(Json.obj("role", role.role().title(), "before_percent", b, "after_percent", a,
                "improvement", Json.round1(a - b)));
    }
}
