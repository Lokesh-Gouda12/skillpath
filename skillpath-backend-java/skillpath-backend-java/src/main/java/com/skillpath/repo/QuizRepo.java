package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.Attempt;
import com.skillpath.model.Models.Question;
import com.skillpath.util.Json;
import com.skillpath.util.Times;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Quiz questions and the attempts students make. */
public final class QuizRepo {
    private final Database db;

    public QuizRepo(Database db) {
        this.db = db;
    }

    private static final String Q_SELECT =
            "SELECT q.*, s.name AS skill_name FROM questions q JOIN skills s ON s.id = q.skill_id ";

    private static final Database.RowMapper<Question> QUESTION = rs -> new Question(
            rs.getInt("id"), rs.getInt("skill_id"), rs.getString("skill_name"), rs.getString("question_text"),
            Rs.stringList(rs, "options"), rs.getInt("correct_index"), rs.getInt("difficulty"),
            rs.getString("explanation"), rs.getBoolean("is_active"));

    private static final String A_SELECT =
            "SELECT a.*, s.name AS skill_name FROM attempts a JOIN skills s ON s.id = a.skill_id ";

    private static final Database.RowMapper<Attempt> ATTEMPT = rs -> new Attempt(
            rs.getInt("id"), rs.getInt("user_id"), rs.getInt("skill_id"), rs.getString("skill_name"),
            Rs.intList(rs, "question_ids"), Rs.doubleOrNull(rs, "score_pct"), Rs.intOrNull(rs, "level_awarded"),
            Rs.time(rs, "started_at"), Rs.time(rs, "submitted_at"));

    // ================================================================== questions
    public List<Question> activeForSkill(int skillId) {
        return db.query(Q_SELECT + "WHERE q.skill_id = ? AND q.is_active = TRUE ORDER BY q.id", QUESTION, skillId);
    }

    public Map<Integer, Integer> activeCountsBySkill() {
        Map<Integer, Integer> counts = new HashMap<>();
        db.query("SELECT skill_id, COUNT(*) AS n FROM questions WHERE is_active = TRUE GROUP BY skill_id", rs -> {
            counts.put(rs.getInt("skill_id"), rs.getInt("n"));
            return null;
        });
        return counts;
    }

    public Optional<Question> question(int id) {
        return db.queryOne(Q_SELECT + "WHERE q.id = ?", QUESTION, id);
    }

    public List<Question> byIds(List<Integer> ids) {
        if (ids.isEmpty()) return List.of();
        return db.query(Q_SELECT + "WHERE q.id IN (" + Database.placeholders(ids.size()) + ") ORDER BY q.id",
                QUESTION, ids.toArray());
    }

    public List<Question> list(Integer skillId, Boolean active) {
        StringBuilder sql = new StringBuilder(Q_SELECT + "WHERE 1 = 1");
        List<Object> args = new ArrayList<>();
        if (skillId != null) { sql.append(" AND q.skill_id = ?"); args.add(skillId); }
        if (active != null) { sql.append(" AND q.is_active = ?"); args.add(active); }
        sql.append(" ORDER BY q.skill_id, q.id");
        return db.query(sql.toString(), QUESTION, args.toArray());
    }

    public int insert(int skillId, String text, List<String> options, int correct, int difficulty,
                      String explanation, boolean active) {
        return db.insert("INSERT INTO questions (skill_id, question_text, options, correct_index, difficulty, "
                + "explanation, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)",
                skillId, text, Json.stringify(options), correct, difficulty, explanation, active);
    }

    public void update(int id, int skillId, String text, List<String> options, int correct, int difficulty,
                       String explanation, boolean active) {
        db.update("UPDATE questions SET skill_id = ?, question_text = ?, options = ?, correct_index = ?, "
                + "difficulty = ?, explanation = ?, is_active = ? WHERE id = ?",
                skillId, text, Json.stringify(options), correct, difficulty, explanation, active, id);
    }

    public void setActive(int id, boolean active) {
        db.update("UPDATE questions SET is_active = ? WHERE id = ?", active, id);
    }

    public long countActive() { return db.count("SELECT COUNT(*) FROM questions WHERE is_active = TRUE"); }

    // ================================================================== attempts
    public int startAttempt(int userId, int skillId, List<Integer> questionIds) {
        return db.insert("INSERT INTO attempts (user_id, skill_id, question_ids, answers, started_at) "
                + "VALUES (?, ?, ?, '{}', ?)", userId, skillId, Json.stringify(questionIds), Times.now());
    }

    public Optional<Attempt> attempt(int id) {
        return db.queryOne(A_SELECT + "WHERE a.id = ?", ATTEMPT, id);
    }

    public void finishAttempt(int id, Map<String, Object> answers, double score, int level) {
        db.update("UPDATE attempts SET answers = ?, score_pct = ?, level_awarded = ?, submitted_at = ? WHERE id = ?",
                Json.stringify(answers), score, level, Times.now(), id);
    }

    public List<Attempt> submitted(int userId, Integer limit) {
        return db.query(A_SELECT + "WHERE a.user_id = ? AND a.submitted_at IS NOT NULL "
                + "ORDER BY a.submitted_at DESC, a.id DESC" + (limit == null ? "" : " LIMIT " + limit), ATTEMPT, userId);
    }

    /** skillId -> best score the student ever got. */
    public Map<Integer, Double> bestScores(int userId) {
        Map<Integer, Double> best = new HashMap<>();
        db.query("SELECT skill_id, MAX(score_pct) AS best FROM attempts WHERE user_id = ? "
                + "AND submitted_at IS NOT NULL GROUP BY skill_id", rs -> {
            best.put(rs.getInt("skill_id"), rs.getDouble("best"));
            return null;
        }, userId);
        return best;
    }

    public long countSubmittedBy(int userId) {
        return db.count("SELECT COUNT(*) FROM attempts WHERE user_id = ? AND submitted_at IS NOT NULL", userId);
    }
}
