package com.skillpath.controller;

import com.skillpath.config.Config;
import com.skillpath.model.Models.Requirement;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.Skill;
import com.skillpath.model.Models.User;
import com.skillpath.model.Models.UserSkill;
import com.skillpath.service.Engine;
import com.skillpath.util.Json;
import com.skillpath.util.Jwt;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Turns model objects into the JSON shapes the website expects. */
final class Views {
    private Views() {}

    static Map<String, Object> user(User u) {
        return Json.obj("id", u.id(), "email", u.email(), "full_name", u.fullName(), "role", u.role());
    }

    static Map<String, Object> token(User u, Config config) {
        return Json.obj("access_token", Jwt.create(u.id(), u.role(), config.secretKey, config.tokenMinutes),
                "token_type", "bearer", "user", user(u));
    }

    static List<Map<String, Object>> userSkills(List<UserSkill> skills) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (UserSkill s : skills) {
            out.add(Json.obj("skill_id", s.skillId(), "name", s.skillName(), "category", s.category(),
                    "level", s.level(), "level_label", Engine.levelLabel(s.level()), "source", s.source(),
                    "verified", s.verified(), "score_pct", s.scorePct(), "updated_at", s.updatedAt()));
        }
        return out;
    }

    static Map<String, Object> skill(Skill s, Map<Integer, List<Integer>> prereqIds, Map<Integer, Skill> byId) {
        List<Map<String, Object>> prereqs = new ArrayList<>();
        for (int id : prereqIds.getOrDefault(s.id(), List.of())) {
            Skill p = byId.get(id);
            if (p != null) prereqs.add(Json.obj("id", p.id(), "name", p.name()));
        }
        return Json.obj("id", s.id(), "name", s.name(), "category", s.category(), "aliases", s.aliases(),
                "is_active", s.active(), "prerequisites", prereqs);
    }

    static Map<String, Object> role(RoleFull r) {
        List<Map<String, Object>> skills = new ArrayList<>();
        for (Requirement q : r.requirements()) {
            skills.add(Json.obj("skill_id", q.skillId(), "skill", q.skillName(), "category", q.category(),
                    "required_level", q.requiredLevel(), "required_label", Engine.levelLabel(q.requiredLevel()),
                    "importance", q.importance()));
        }
        return Json.obj("id", r.role().id(), "title", r.role().title(), "description", r.role().description(),
                "demand_score", r.role().demandScore(), "avg_salary_lpa", r.role().avgSalaryLpa(),
                "is_active", r.role().active(), "skills", skills);
    }
}
