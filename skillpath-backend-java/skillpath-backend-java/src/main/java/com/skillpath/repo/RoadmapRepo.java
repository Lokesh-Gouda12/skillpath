package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.RoadmapItem;
import com.skillpath.util.Times;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/** The steps of each student's personal learning roadmap. */
public final class RoadmapRepo {
    private final Database db;

    public RoadmapRepo(Database db) {
        this.db = db;
    }

    private static final String SELECT =
            "SELECT ri.*, s.name AS skill_name, s.category AS skill_category "
            + "FROM roadmap_items ri JOIN skills s ON s.id = ri.skill_id ";

    private static final Database.RowMapper<RoadmapItem> MAPPER = rs -> new RoadmapItem(
            rs.getInt("id"), rs.getInt("user_id"), rs.getInt("role_id"), rs.getInt("skill_id"),
            rs.getString("skill_name"), rs.getString("skill_category"), rs.getInt("step_no"),
            rs.getInt("target_level"), rs.getString("reason"), rs.getString("status"),
            Rs.time(rs, "completed_at"));

    public List<RoadmapItem> items(int userId, int roleId) {
        return db.query(SELECT + "WHERE ri.user_id = ? AND ri.role_id = ? ORDER BY ri.step_no", MAPPER, userId, roleId);
    }

    public Optional<RoadmapItem> find(int id) {
        return db.queryOne(SELECT + "WHERE ri.id = ?", MAPPER, id);
    }

    public void deleteFor(int userId, int roleId) {
        db.update("DELETE FROM roadmap_items WHERE user_id = ? AND role_id = ?", userId, roleId);
    }

    public void insert(int userId, int roleId, int skillId, int stepNo, int targetLevel, String reason,
                       String status, LocalDateTime completedAt) {
        db.insert("INSERT INTO roadmap_items (user_id, role_id, skill_id, step_no, target_level, reason, status, "
                + "completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                userId, roleId, skillId, stepNo, targetLevel, reason, status, completedAt);
    }

    public void setStatus(int id, String status) {
        db.update("UPDATE roadmap_items SET status = ?, completed_at = ? WHERE id = ?", status,
                status.equals("done") ? Times.now() : null, id);
    }

    /** After a level goes up (for example after a test), finish every step that is now satisfied. */
    public void markDoneUpTo(int userId, int skillId, int level) {
        db.update("UPDATE roadmap_items SET status = 'done', completed_at = ? "
                + "WHERE user_id = ? AND skill_id = ? AND status <> 'done' AND target_level <= ?",
                Times.now(), userId, skillId, level);
    }

    public long countDone(int userId) {
        return db.count("SELECT COUNT(*) FROM roadmap_items WHERE user_id = ? AND status = 'done'", userId);
    }
}
