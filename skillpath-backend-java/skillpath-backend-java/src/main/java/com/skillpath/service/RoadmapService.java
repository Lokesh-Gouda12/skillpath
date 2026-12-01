package com.skillpath.service;

import com.skillpath.db.Database;
import com.skillpath.model.Models.Resource;
import com.skillpath.model.Models.RoadmapItem;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.repo.CatalogRepo;
import com.skillpath.repo.ResourceRepo;
import com.skillpath.repo.RoadmapRepo;
import com.skillpath.repo.UserSkillRepo;
import com.skillpath.util.Json;
import com.skillpath.util.Times;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Builds, saves and presents a student's learning roadmap for a target role. */
public final class RoadmapService {
    private static final int HOURS_PER_LEVEL = 12; // rough effort per level gained

    private final Database db;
    private final CatalogRepo catalog;
    private final RoadmapRepo roadmap;
    private final ResourceRepo resources;
    private final UserSkillRepo userSkills;

    public RoadmapService(Database db, CatalogRepo catalog, RoadmapRepo roadmap,
                          ResourceRepo resources, UserSkillRepo userSkills) {
        this.db = db;
        this.catalog = catalog;
        this.roadmap = roadmap;
        this.resources = resources;
        this.userSkills = userSkills;
    }

    /** (Re)builds the roadmap. Steps the student already finished keep their status. */
    public void generate(int userId, RoleFull role, Map<Integer, Integer> levels) {
        Map<Integer, String> oldStatus = new HashMap<>();
        for (RoadmapItem i : roadmap.items(userId, role.role().id())) oldStatus.put(i.skillId(), i.status());

        List<Engine.PlanStep> plan = Engine.planRoadmap(role, levels, catalog.skillsById(), catalog.prerequisiteIds());

        db.transaction(() -> {
            roadmap.deleteFor(userId, role.role().id());
            int pos = 1;
            for (Engine.PlanStep step : plan) {
                int skillId = step.skill.id();
                String status = oldStatus.getOrDefault(skillId, "todo");
                if (levels.getOrDefault(skillId, 0) >= step.targetLevel) status = "done";
                roadmap.insert(userId, role.role().id(), skillId, pos++, step.targetLevel, step.reason, status,
                        status.equals("done") ? Times.now() : null);
            }
        });
    }

    /** The roadmap as JSON for the website, with resources and hour estimates. */
    public Map<String, Object> view(int userId, RoleFull role) {
        Map<Integer, Integer> levels = userSkills.levels(userId);
        List<Map<String, Object>> out = new ArrayList<>();
        double remainingHours = 0.0;
        int done = 0;

        for (RoadmapItem it : roadmap.items(userId, role.role().id())) {
            int cur = levels.getOrDefault(it.skillId(), 0);
            List<Resource> res = new ArrayList<>(resources.activeForSkill(it.skillId()));
            res.sort(Comparator.comparingInt(r -> Math.abs(r.level() - it.targetLevel())));

            int hours = Math.max(it.targetLevel() - cur, 0) * HOURS_PER_LEVEL;
            if (it.status().equals("done")) done++;
            else remainingHours += hours;

            List<Map<String, Object>> resJson = new ArrayList<>();
            for (Resource r : res.subList(0, Math.min(3, res.size()))) {
                resJson.add(Json.obj("id", r.id(), "title", r.title(), "url", r.url(), "type", r.type(),
                        "level", r.level(), "duration_hours", r.durationHours(), "is_free", r.free()));
            }
            out.add(Json.obj(
                    "id", it.id(), "position", it.position(), "skill_id", it.skillId(), "skill", it.skillName(),
                    "category", it.category(), "reason", it.reason(), "status", it.status(),
                    "current_level", cur, "current_label", Engine.levelLabel(cur),
                    "target_level", it.targetLevel(), "target_label", Engine.levelLabel(it.targetLevel()),
                    "estimated_hours", hours, "resources", resJson));
        }

        return Json.obj(
                "role", Json.obj("id", role.role().id(), "title", role.role().title()),
                "match_percent", Engine.match(role, levels),
                "total_items", out.size(), "completed_items", done,
                "completion_percent", out.isEmpty() ? 0.0 : Json.round1(100.0 * done / out.size()),
                "remaining_hours", Json.round1(remainingHours),
                "items", out);
    }
}
