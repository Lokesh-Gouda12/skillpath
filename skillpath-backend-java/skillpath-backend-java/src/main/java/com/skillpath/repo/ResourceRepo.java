package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.model.Models.Resource;
import java.util.List;
import java.util.Optional;

/** Learning resources (courses, docs, videos...) shown in roadmaps. */
public final class ResourceRepo {
    private final Database db;

    public ResourceRepo(Database db) {
        this.db = db;
    }

    private static final String SELECT =
            "SELECT r.*, s.name AS skill_name FROM resources r JOIN skills s ON s.id = r.skill_id ";

    private static final Database.RowMapper<Resource> MAPPER = rs -> new Resource(
            rs.getInt("id"), rs.getInt("skill_id"), rs.getString("skill_name"), rs.getString("title"),
            rs.getString("url"), rs.getString("kind"), rs.getInt("level"), rs.getDouble("duration_hours"),
            rs.getBoolean("is_free"), rs.getBoolean("is_active"));

    public List<Resource> activeForSkill(int skillId) {
        return db.query(SELECT + "WHERE r.skill_id = ? AND r.is_active = TRUE ORDER BY r.id", MAPPER, skillId);
    }

    public List<Resource> list(Integer skillId) {
        if (skillId == null) return db.query(SELECT + "ORDER BY r.skill_id, r.level, r.id", MAPPER);
        return db.query(SELECT + "WHERE r.skill_id = ? ORDER BY r.skill_id, r.level, r.id", MAPPER, skillId);
    }

    public Optional<Resource> find(int id) {
        return db.queryOne(SELECT + "WHERE r.id = ?", MAPPER, id);
    }

    public int insert(int skillId, String title, String url, String type, int level, double hours,
                      boolean free, boolean active) {
        return db.insert("INSERT INTO resources (skill_id, title, url, kind, level, duration_hours, is_free, is_active) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)", skillId, title, url, type, level, hours, free, active);
    }

    public void update(int id, int skillId, String title, String url, String type, int level, double hours,
                       boolean free, boolean active) {
        db.update("UPDATE resources SET skill_id = ?, title = ?, url = ?, kind = ?, level = ?, duration_hours = ?, "
                + "is_free = ?, is_active = ? WHERE id = ?", skillId, title, url, type, level, hours, free, active, id);
    }

    public void setActive(int id, boolean active) {
        db.update("UPDATE resources SET is_active = ? WHERE id = ?", active, id);
    }

    public long countActive() { return db.count("SELECT COUNT(*) FROM resources WHERE is_active = TRUE"); }
}
