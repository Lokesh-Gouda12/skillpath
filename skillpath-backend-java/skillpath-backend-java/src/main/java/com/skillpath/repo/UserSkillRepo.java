package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.UserSkill;
import com.skillpath.util.Times;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** The skills each student has, with level, source and whether a test verified it. */
public final class UserSkillRepo {
    private final Database db;

    public UserSkillRepo(Database db) {
        this.db = db;
    }

    private static final String SELECT =
            "SELECT us.*, s.name AS skill_name, s.category AS skill_category "
            + "FROM user_skills us JOIN skills s ON s.id = us.skill_id ";

    private static final Database.RowMapper<UserSkill> MAPPER = rs -> new UserSkill(
            rs.getInt("id"), rs.getInt("user_id"), rs.getInt("skill_id"), rs.getString("skill_name"),
            rs.getString("skill_category"), rs.getInt("level"), rs.getString("source"),
            rs.getBoolean("verified"), Rs.doubleOrNull(rs, "score_pct"), Rs.time(rs, "updated_at"));

    /** Strongest skills first, then alphabetical. */
    public List<UserSkill> forUser(int userId) {
        return db.query(SELECT + "WHERE us.user_id = ? ORDER BY us.level DESC, s.name", MAPPER, userId);
    }

    public List<UserSkill> verifiedForUser(int userId) {
        return db.query(SELECT + "WHERE us.user_id = ? AND us.verified = TRUE ORDER BY us.level DESC, us.id",
                MAPPER, userId);
    }

    /** skillId -> level, for matching against roles. */
    public Map<Integer, Integer> levels(int userId) {
        Map<Integer, Integer> levels = new HashMap<>();
        for (UserSkill us : forUser(userId)) levels.put(us.skillId(), us.level());
        return levels;
    }

    public Optional<UserSkill> find(int userId, int skillId) {
        return db.queryOne(SELECT + "WHERE us.user_id = ? AND us.skill_id = ?", MAPPER, userId, skillId);
    }

    /** The student says "I know this skill at level X". */
    public void saveSelfDeclared(int userId, int skillId, int level) {
        if (find(userId, skillId).isPresent()) {
            db.update("UPDATE user_skills SET level = ?, source = 'self', updated_at = ? "
                    + "WHERE user_id = ? AND skill_id = ?", level, Times.now(), userId, skillId);
        } else {
            db.insert("INSERT INTO user_skills (user_id, skill_id, level, source, verified, updated_at) "
                    + "VALUES (?, ?, ?, 'self', FALSE, ?)", userId, skillId, level, Times.now());
        }
    }

    public void addFromResume(int userId, int skillId, int level) {
        db.insert("INSERT INTO user_skills (user_id, skill_id, level, source, verified, updated_at) "
                + "VALUES (?, ?, ?, 'resume', FALSE, ?)", userId, skillId, level, Times.now());
    }

    /** Passing a test verifies the skill and replaces any self-claimed level. */
    public void saveVerified(int userId, int skillId, int level, double scorePct) {
        if (find(userId, skillId).isPresent()) {
            db.update("UPDATE user_skills SET level = ?, source = 'assessment', verified = TRUE, score_pct = ?, "
                    + "updated_at = ? WHERE user_id = ? AND skill_id = ?", level, scorePct, Times.now(), userId, skillId);
        } else {
            db.insert("INSERT INTO user_skills (user_id, skill_id, level, source, verified, score_pct, updated_at) "
                    + "VALUES (?, ?, ?, 'assessment', TRUE, ?, ?)", userId, skillId, level, scorePct, Times.now());
        }
    }

    public boolean delete(int userId, int skillId) {
        return db.update("DELETE FROM user_skills WHERE user_id = ? AND skill_id = ?", userId, skillId) > 0;
    }
}
