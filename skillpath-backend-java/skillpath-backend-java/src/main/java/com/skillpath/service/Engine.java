package com.skillpath.service;

import com.skillpath.model.Models.Requirement;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.Skill;
import com.skillpath.util.Json;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The brain of SkillPath. Pure logic: no database, no HTTP. Give it a role and the student's
 * skill levels and it answers: how well do they match, what is missing, and what to learn in
 * which order. Because it has no side effects it is easy to test (see SelfTest).
 */
public final class Engine {
    private static final String[] LEVEL_LABELS = {"None", "Beginner", "Intermediate", "Advanced"};

    private Engine() {}

    public static String levelLabel(int level) {
        return LEVEL_LABELS[Math.max(0, Math.min(level, 3))];
    }

    private static int have(Map<Integer, Integer> levels, Requirement r) {
        return levels.getOrDefault(r.skillId(), 0);
    }

    // ================================================================== matching
    /**
     * Importance-weighted % of the role's requirements the student covers.
     * A skill at half the required level earns half the credit.
     */
    public static double match(RoleFull role, Map<Integer, Integer> levels) {
        List<Requirement> reqs = role.activeRequirements();
        int total = 0;
        for (Requirement r : reqs) total += r.importance();
        if (total == 0) return 0.0;

        double got = 0;
        for (Requirement r : reqs) {
            got += r.importance() * Math.min((double) have(levels, r) / r.requiredLevel(), 1.0);
        }
        return Json.round1(100 * got / total);
    }

    /** Every role with its match %, best first (ties broken by market demand). */
    public static List<Map<String, Object>> recommend(List<RoleFull> roles, Map<Integer, Integer> levels, int limit) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (RoleFull role : roles) {
            List<String> matched = new ArrayList<>();
            List<String> partial = new ArrayList<>();
            List<String> missing = new ArrayList<>();
            List<Requirement> reqs = role.activeRequirements();

            for (Requirement r : reqs) {
                int h = have(levels, r);
                if (h >= r.requiredLevel()) matched.add(r.skillName());
                else if (h > 0) partial.add(r.skillName());
                else missing.add(r.skillName());
            }

            // explainability: tell the student WHY this role was suggested
            String why = "You fully meet " + matched.size() + " of " + reqs.size() + " required skills"
                    + (partial.isEmpty() ? "" : ", and have a start on " + partial.size() + " more")
                    + ". Market demand for this role is " + role.role().demandScore() + "/100.";

            out.add(Json.obj(
                    "role_id", role.role().id(), "title", role.role().title(),
                    "description", role.role().description(), "match_percent", match(role, levels),
                    "demand_score", role.role().demandScore(), "avg_salary_lpa", role.role().avgSalaryLpa(),
                    "matched_skills", matched, "partial_skills", partial, "missing_skills", missing,
                    "why", why));
        }
        out.sort(Comparator
                .comparingDouble((Map<String, Object> m) -> -(Double) m.get("match_percent"))
                .thenComparingInt(m -> -(Integer) m.get("demand_score")));
        return out.subList(0, Math.min(limit, out.size()));
    }

    // ================================================================== skill gap
    public static Map<String, Object> gap(RoleFull role, Map<Integer, Integer> levels) {
        List<Map<String, Object>> items = new ArrayList<>();
        int met = 0, partial = 0, missing = 0;

        for (Requirement r : role.activeRequirements()) {
            int cur = have(levels, r);
            int gap = Math.max(r.requiredLevel() - cur, 0);
            String status = gap == 0 ? "met" : (cur > 0 ? "partial" : "missing");
            if (status.equals("met")) met++;
            else if (status.equals("partial")) partial++;
            else missing++;

            items.add(Json.obj(
                    "skill_id", r.skillId(), "skill", r.skillName(), "category", r.category(),
                    "required_level", r.requiredLevel(), "required_label", levelLabel(r.requiredLevel()),
                    "current_level", cur, "current_label", levelLabel(cur), "gap", gap,
                    "importance", r.importance(), "status", status,
                    "priority", gap * r.importance())); // what to learn first
        }
        items.sort(Comparator
                .comparingInt((Map<String, Object> m) -> -(Integer) m.get("priority"))
                .thenComparingInt(m -> -(Integer) m.get("importance")));

        return Json.obj(
                "role", Json.obj("id", role.role().id(), "title", role.role().title()),
                "match_percent", match(role, levels),
                "summary", Json.obj("met", met, "partial", partial, "missing", missing),
                "items", items);
    }

    // ================================================================== roadmap planning
    /** One skill to learn: how far to take it and why it is on the list. */
    public static final class PlanStep {
        public final Skill skill;
        public int targetLevel;
        public String reason; // "gap" or "prerequisite"

        PlanStep(Skill skill, int targetLevel, String reason) {
            this.skill = skill;
            this.targetLevel = targetLevel;
            this.reason = reason;
        }
    }

    /**
     * Gap skills ordered by priority, with missing prerequisites pulled in BEFORE the
     * skills that need them (a depth-first walk over the prerequisite graph).
     */
    public static List<PlanStep> planRoadmap(RoleFull role, Map<Integer, Integer> levels,
                                             Map<Integer, Skill> skills, Map<Integer, List<Integer>> prereqs) {
        List<Requirement> gaps = new ArrayList<>();
        for (Requirement r : role.activeRequirements()) {
            if (have(levels, r) < r.requiredLevel()) gaps.add(r);
        }
        gaps.sort(Comparator.comparingInt((Requirement r) -> -((r.requiredLevel() - have(levels, r)) * r.importance())));

        Map<Integer, PlanStep> targets = new LinkedHashMap<>();
        List<Integer> order = new ArrayList<>();
        Set<Integer> visiting = new HashSet<>();

        class Walker {
            void visit(Skill skill, int targetLevel, String reason) {
                PlanStep existing = targets.get(skill.id());
                if (existing != null) {
                    existing.targetLevel = Math.max(existing.targetLevel, targetLevel);
                    if (reason.equals("gap")) existing.reason = "gap";
                    return;
                }
                if (!visiting.add(skill.id())) return; // already on the current path: avoid loops
                for (int prereqId : prereqs.getOrDefault(skill.id(), List.of())) {
                    Skill p = skills.get(prereqId);
                    if (p != null && p.active() && levels.getOrDefault(p.id(), 0) < 1) {
                        visit(p, 1, "prerequisite");
                    }
                }
                visiting.remove(skill.id());
                targets.put(skill.id(), new PlanStep(skill, targetLevel, reason));
                order.add(skill.id());
            }
        }
        Walker walker = new Walker();
        for (Requirement r : gaps) {
            Skill s = skills.get(r.skillId());
            if (s != null) walker.visit(s, r.requiredLevel(), "gap");
        }

        List<PlanStep> plan = new ArrayList<>();
        for (int id : order) plan.add(targets.get(id));
        return plan;
    }
}
