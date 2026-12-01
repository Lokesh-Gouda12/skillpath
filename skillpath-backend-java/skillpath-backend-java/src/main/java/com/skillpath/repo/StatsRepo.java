package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.util.Json;
import java.util.List;
import java.util.Map;

/** Read-only numbers for the admin overview page. */
public final class StatsRepo {
    private final Database db;

    public StatsRepo(Database db) {
        this.db = db;
    }

    /** [{"role": "Data Analyst", "students": 4}, ...] top 5 career goals. */
    public List<Map<String, Object>> topTargetRoles() {
        return db.query("SELECT r.title, COUNT(p.id) AS n FROM career_roles r "
                + "JOIN student_profiles p ON p.target_role_id = r.id "
                + "GROUP BY r.id, r.title ORDER BY n DESC, r.id LIMIT 5",
                rs -> Json.obj("role", rs.getString("title"), "students", rs.getInt("n")));
    }

    /** [{"skill": "Python", "attempts": 9, "avg_score": 71.5}, ...] top 5 most taken tests. */
    public List<Map<String, Object>> mostTakenQuizzes() {
        return db.query("SELECT s.name, COUNT(a.id) AS n, AVG(a.score_pct) AS avg_score FROM skills s "
                + "JOIN attempts a ON a.skill_id = s.id WHERE a.submitted_at IS NOT NULL "
                + "GROUP BY s.id, s.name ORDER BY n DESC, s.id LIMIT 5",
                rs -> Json.obj("skill", rs.getString("name"), "attempts", rs.getInt("n"),
                        "avg_score", Json.round1(rs.getDouble("avg_score"))));
    }

    public long completedQuizzes() {
        return db.count("SELECT COUNT(*) FROM attempts WHERE submitted_at IS NOT NULL");
    }

    public double averageQuizScore() {
        return db.queryOne("SELECT AVG(score_pct) FROM attempts WHERE submitted_at IS NOT NULL",
                rs -> rs.getDouble(1)).orElse(0.0);
    }
}
