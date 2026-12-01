package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.Requirement;
import com.skillpath.model.Models.Role;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.Skill;
import com.skillpath.util.Json;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** The catalog: skills (with prerequisites) and career roles (with required skills). */
public final class CatalogRepo {
    private final Database db;

    public CatalogRepo(Database db) {
        this.db = db;
    }

    /** What an admin sends for one required skill of a role. */
    public record RequirementInput(int skillId, int requiredLevel, int importance) {}

    private static final Database.RowMapper<Skill> SKILL = rs -> new Skill(
            rs.getInt("id"), rs.getString("name"), rs.getString("category"),
            Rs.stringList(rs, "aliases"), rs.getBoolean("is_active"));

    private static final Database.RowMapper<Role> ROLE = rs -> new Role(
            rs.getInt("id"), rs.getString("title"), rs.getString("description"),
            rs.getInt("demand_score"), Rs.doubleOrNull(rs, "avg_salary_lpa"), rs.getBoolean("is_active"));

    private static final String REQ_SELECT =
            "SELECT rs.id, rs.role_id, rs.skill_id, s.name, s.category, s.is_active AS skill_active, "
            + "rs.required_level, rs.importance FROM role_skills rs JOIN skills s ON s.id = rs.skill_id ";

    private static final Database.RowMapper<Requirement> REQ = rs -> new Requirement(
            rs.getInt("id"), rs.getInt("role_id"), rs.getInt("skill_id"), rs.getString("name"),
            rs.getString("category"), rs.getBoolean("skill_active"), rs.getInt("required_level"),
            rs.getInt("importance"));

    // ================================================================== skills
    public List<Skill> skills(boolean activeOnly, String nameContains, String category) {
        StringBuilder sql = new StringBuilder("SELECT * FROM skills WHERE 1 = 1");
        List<Object> args = new ArrayList<>();
        if (activeOnly) sql.append(" AND is_active = TRUE");
        if (nameContains != null && !nameContains.isEmpty()) {
            sql.append(" AND LOWER(name) LIKE ?");
            args.add("%" + nameContains.toLowerCase() + "%");
        }
        if (category != null && !category.isEmpty()) {
            sql.append(" AND category = ?");
            args.add(category);
        }
        sql.append(" ORDER BY category, name");
        return db.query(sql.toString(), SKILL, args.toArray());
    }

    public Optional<Skill> skill(int id) {
        return db.queryOne("SELECT * FROM skills WHERE id = ?", SKILL, id);
    }

    public Map<Integer, Skill> skillsById() {
        Map<Integer, Skill> map = new LinkedHashMap<>();
        for (Skill s : db.query("SELECT * FROM skills ORDER BY id", SKILL)) map.put(s.id(), s);
        return map;
    }

    /** Looks a skill up by name ignoring upper/lower case, optionally ignoring one id. */
    public Optional<Skill> skillByName(String name, Integer exceptId) {
        return db.queryOne("SELECT * FROM skills WHERE LOWER(name) = ? AND id <> ?", SKILL,
                name.toLowerCase(), exceptId == null ? -1 : exceptId);
    }

    public int insertSkill(String name, String category, List<String> aliases, boolean active) {
        return db.insert("INSERT INTO skills (name, category, aliases, is_active) VALUES (?, ?, ?, ?)",
                name, category, Json.stringify(aliases), active);
    }

    public void updateSkill(int id, String name, String category, List<String> aliases, Boolean active) {
        if (name != null) db.update("UPDATE skills SET name = ? WHERE id = ?", name, id);
        if (category != null) db.update("UPDATE skills SET category = ? WHERE id = ?", category, id);
        if (aliases != null) db.update("UPDATE skills SET aliases = ? WHERE id = ?", Json.stringify(aliases), id);
        if (active != null) db.update("UPDATE skills SET is_active = ? WHERE id = ?", active, id);
    }

    public List<Skill> prerequisites(int skillId) {
        return db.query("SELECT s.* FROM skills s JOIN skill_prereqs p ON p.prereq_id = s.id "
                + "WHERE p.skill_id = ? ORDER BY s.id", SKILL, skillId);
    }

    /** skillId -> ids of the skills that must be learned first (in id order). */
    public Map<Integer, List<Integer>> prerequisiteIds() {
        Map<Integer, List<Integer>> map = new HashMap<>();
        db.query("SELECT skill_id, prereq_id FROM skill_prereqs ORDER BY skill_id, prereq_id", rs -> {
            map.computeIfAbsent(rs.getInt("skill_id"), k -> new ArrayList<>()).add(rs.getInt("prereq_id"));
            return null;
        });
        return map;
    }

    public void setPrerequisites(int skillId, List<Integer> prereqIds) {
        db.transaction(() -> {
            db.update("DELETE FROM skill_prereqs WHERE skill_id = ?", skillId);
            for (int id : prereqIds) {
                db.update("INSERT INTO skill_prereqs (skill_id, prereq_id) VALUES (?, ?)", skillId, id);
            }
        });
    }

    // ================================================================== roles
    public List<Role> roles(boolean activeOnly) {
        return db.query("SELECT * FROM career_roles" + (activeOnly ? " WHERE is_active = TRUE" : "")
                + " ORDER BY title", ROLE);
    }

    public Optional<Role> role(int id) {
        return db.queryOne("SELECT * FROM career_roles WHERE id = ?", ROLE, id);
    }

    public Optional<Role> roleByTitle(String title, Integer exceptId) {
        return db.queryOne("SELECT * FROM career_roles WHERE LOWER(title) = ? AND id <> ?", ROLE,
                title.toLowerCase(), exceptId == null ? -1 : exceptId);
    }

    public List<Requirement> requirements(int roleId) {
        return db.query(REQ_SELECT + "WHERE rs.role_id = ? ORDER BY rs.id", REQ, roleId);
    }

    public Optional<RoleFull> fullRole(int roleId) {
        return role(roleId).map(r -> new RoleFull(r, requirements(roleId)));
    }

    /** Every role with its requirements, using just two queries. Ordered by role id. */
    public List<RoleFull> fullRoles(boolean activeOnly) {
        Map<Integer, List<Requirement>> byRole = new HashMap<>();
        for (Requirement r : db.query(REQ_SELECT + "ORDER BY rs.id", REQ)) {
            byRole.computeIfAbsent(r.roleId(), k -> new ArrayList<>()).add(r);
        }
        List<RoleFull> out = new ArrayList<>();
        for (Role r : db.query("SELECT * FROM career_roles" + (activeOnly ? " WHERE is_active = TRUE" : "")
                + " ORDER BY id", ROLE)) {
            out.add(new RoleFull(r, byRole.getOrDefault(r.id(), List.of())));
        }
        return out;
    }

    public int insertRole(String title, String description, int demand, Double salary, boolean active) {
        return db.insert("INSERT INTO career_roles (title, description, demand_score, avg_salary_lpa, is_active) "
                + "VALUES (?, ?, ?, ?, ?)", title, description, demand, salary, active);
    }

    public void updateRole(int id, String title, String description, Integer demand,
                           boolean salaryGiven, Double salary, Boolean active) {
        if (title != null) db.update("UPDATE career_roles SET title = ? WHERE id = ?", title, id);
        if (description != null) db.update("UPDATE career_roles SET description = ? WHERE id = ?", description, id);
        if (demand != null) db.update("UPDATE career_roles SET demand_score = ? WHERE id = ?", demand, id);
        if (salaryGiven) db.update("UPDATE career_roles SET avg_salary_lpa = ? WHERE id = ?", salary, id);
        if (active != null) db.update("UPDATE career_roles SET is_active = ? WHERE id = ?", active, id);
    }

    public void replaceRequirements(int roleId, List<RequirementInput> items) {
        db.transaction(() -> {
            db.update("DELETE FROM role_skills WHERE role_id = ?", roleId);
            for (RequirementInput r : items) {
                db.update("INSERT INTO role_skills (role_id, skill_id, required_level, importance) VALUES (?, ?, ?, ?)",
                        roleId, r.skillId(), r.requiredLevel(), r.importance());
            }
        });
    }

    // ================================================================== counts for the admin overview
    public long countActiveSkills() { return db.count("SELECT COUNT(*) FROM skills WHERE is_active = TRUE"); }
    public long countActiveRoles() { return db.count("SELECT COUNT(*) FROM career_roles WHERE is_active = TRUE"); }
    public boolean isEmpty() { return db.count("SELECT COUNT(*) FROM skills") == 0; }
}
