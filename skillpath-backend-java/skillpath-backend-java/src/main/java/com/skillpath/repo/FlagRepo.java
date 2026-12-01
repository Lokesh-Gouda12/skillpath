package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.Flag;
import com.skillpath.util.Times;
import java.util.List;
import java.util.Optional;

/** Reports from students about wrong questions or bad resources. */
public final class FlagRepo {
    private final Database db;

    public FlagRepo(Database db) {
        this.db = db;
    }

    private static final Database.RowMapper<Flag> MAPPER = rs -> new Flag(
            rs.getInt("id"), rs.getInt("reporter_id"), rs.getString("content_type"), rs.getInt("content_id"),
            rs.getString("reason"), rs.getString("status"), rs.getString("admin_note"),
            Rs.time(rs, "created_at"), Rs.time(rs, "reviewed_at"));

    public int insert(int reporterId, String contentType, int contentId, String reason) {
        return db.insert("INSERT INTO flags (reporter_id, content_type, content_id, reason, status, created_at) "
                + "VALUES (?, ?, ?, ?, 'pending', ?)", reporterId, contentType, contentId, reason, Times.now());
    }

    public Optional<Flag> find(int id) {
        return db.queryOne("SELECT * FROM flags WHERE id = ?", MAPPER, id);
    }

    public List<Flag> byStatus(String status) {
        return db.query("SELECT * FROM flags WHERE status = ? ORDER BY created_at, id", MAPPER, status);
    }

    /** Closes every pending flag about the same content in one go. */
    public void resolvePendingFor(String contentType, int contentId, String newStatus, String note) {
        db.update("UPDATE flags SET status = ?, admin_note = ?, reviewed_at = ? "
                + "WHERE content_type = ? AND content_id = ? AND status = 'pending'",
                newStatus, note, Times.now(), contentType, contentId);
    }

    public long countPending() { return db.count("SELECT COUNT(*) FROM flags WHERE status = 'pending'"); }
}
