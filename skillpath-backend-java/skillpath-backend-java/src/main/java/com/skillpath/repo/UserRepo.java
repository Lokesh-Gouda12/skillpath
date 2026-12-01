package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.Profile;
import com.skillpath.model.Models.User;
import com.skillpath.util.Times;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Users, their student profiles, and the activity log. */
public final class UserRepo {
    private final Database db;

    public UserRepo(Database db) {
        this.db = db;
    }

    private static final Database.RowMapper<User> USER = rs -> new User(
            rs.getInt("id"), rs.getString("email"), rs.getString("hashed_password"),
            rs.getString("full_name"), rs.getString("role"), rs.getBoolean("is_active"),
            Rs.time(rs, "created_at"), Rs.time(rs, "last_login"));

    private static final Database.RowMapper<Profile> PROFILE = rs -> new Profile(
            rs.getInt("id"), rs.getInt("user_id"), rs.getString("education"), rs.getString("college"),
            rs.getString("branch"), Rs.intOrNull(rs, "grad_year"), rs.getString("bio"),
            rs.getString("github_url"), rs.getString("linkedin_url"), Rs.intOrNull(rs, "target_role_id"),
            rs.getString("passport_slug"), rs.getBoolean("passport_public"));

    // ================================================================== users
    public Optional<User> findById(int id) {
        return db.queryOne("SELECT * FROM users WHERE id = ?", USER, id);
    }

    public Optional<User> findByEmail(String email) {
        return db.queryOne("SELECT * FROM users WHERE email = ?", USER, email);
    }

    public Optional<User> findAdmin() {
        return db.queryOne("SELECT * FROM users WHERE role = 'admin' ORDER BY id LIMIT 1", USER);
    }

    /** Creates the user and an empty profile together. @return the new user id */
    public int createUser(String email, String passwordHash, String fullName, String role) {
        return db.transaction(() -> {
            int id = db.insert("INSERT INTO users (email, hashed_password, full_name, role, is_active, created_at) "
                    + "VALUES (?, ?, ?, ?, TRUE, ?)", email, passwordHash, fullName, role, Times.now());
            createProfile(id);
            return id;
        });
    }

    private void createProfile(int userId) {
        db.insert("INSERT INTO student_profiles (user_id, passport_slug, passport_public) VALUES (?, ?, FALSE)",
                userId, UUID.randomUUID().toString().replace("-", ""));
    }

    public void touchLogin(int userId) {
        db.update("UPDATE users SET last_login = ? WHERE id = ?", Times.now(), userId);
    }

    public void updatePassword(int userId, String hash) {
        db.update("UPDATE users SET hashed_password = ? WHERE id = ?", hash, userId);
    }

    public void setActive(int userId, boolean active) {
        db.update("UPDATE users SET is_active = ? WHERE id = ?", active, userId);
    }

    public void setCredentials(int userId, String email, String hash) {
        db.update("UPDATE users SET email = ?, hashed_password = ?, is_active = TRUE WHERE id = ?", email, hash, userId);
    }

    public List<User> latest(int limit) {
        return db.query("SELECT * FROM users ORDER BY created_at DESC, id DESC LIMIT " + limit, USER);
    }

    public long countStudents() {
        return db.count("SELECT COUNT(*) FROM users WHERE role = 'student'");
    }

    public long countNewStudents(LocalDateTime since) {
        return db.count("SELECT COUNT(*) FROM users WHERE role = 'student' AND created_at >= ?", since);
    }

    // ================================================================== profiles
    /** The student's profile (created on the fly if an old account has none). */
    public Profile profileOf(int userId) {
        Optional<Profile> p = db.queryOne("SELECT * FROM student_profiles WHERE user_id = ?", PROFILE, userId);
        if (p.isPresent()) return p.get();
        createProfile(userId);
        return db.queryOne("SELECT * FROM student_profiles WHERE user_id = ?", PROFILE, userId).orElseThrow();
    }

    public Optional<Profile> publicProfileBySlug(String slug) {
        return db.queryOne("SELECT * FROM student_profiles WHERE passport_slug = ? AND passport_public = TRUE",
                PROFILE, slug);
    }

    /** Updates only the columns present in 'changes' (column name -> new value, may be null). */
    public void updateProfile(int userId, Map<String, Object> changes) {
        if (changes.isEmpty()) return;
        List<String> sets = new ArrayList<>();
        List<Object> args = new ArrayList<>();
        for (Map.Entry<String, Object> e : changes.entrySet()) {
            sets.add(e.getKey() + " = ?"); // keys come from a fixed whitelist in ProfileController
            args.add(e.getValue());
        }
        args.add(userId);
        db.update("UPDATE student_profiles SET " + String.join(", ", sets) + " WHERE user_id = ?", args.toArray());
    }

    public void setTargetRole(int userId, int roleId) {
        db.update("UPDATE student_profiles SET target_role_id = ? WHERE user_id = ?", roleId, userId);
    }

    public void setPassportPublic(int userId, boolean value) {
        db.update("UPDATE student_profiles SET passport_public = ? WHERE user_id = ?", value, userId);
    }

    public long countProfilesTargeting(int roleId) {
        return db.count("SELECT COUNT(*) FROM student_profiles WHERE target_role_id = ?", roleId);
    }

    // ================================================================== activity log
    public void log(int userId, String action) {
        db.update("INSERT INTO activity (user_id, action, created_at) VALUES (?, ?, ?)", userId, action, Times.now());
    }

    /** The calendar days (UTC) on which the user did something, since a date. */
    public Set<LocalDate> activityDays(int userId, LocalDateTime since) {
        Set<LocalDate> days = new HashSet<>();
        for (LocalDateTime t : db.query("SELECT created_at FROM activity WHERE user_id = ? AND created_at >= ?",
                rs -> Rs.time(rs, "created_at"), userId, since)) {
            days.add(t.toLocalDate());
        }
        return days;
    }

    public List<LocalDateTime> activitySince(LocalDateTime since) {
        return db.query("SELECT created_at FROM activity WHERE created_at >= ?", rs -> Rs.time(rs, "created_at"), since);
    }

    public long countActiveUsersSince(LocalDateTime since) {
        return db.count("SELECT COUNT(DISTINCT user_id) FROM activity WHERE created_at >= ?", since);
    }
}
