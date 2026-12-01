package com.skillpath.repo;

import com.skillpath.db.Database;
import com.skillpath.db.Rs;
import com.skillpath.model.Models.Resume;
import com.skillpath.util.Json;
import com.skillpath.util.Times;
import java.util.List;
import java.util.Optional;

/** Uploaded resumes (we keep the extracted text and the skills we found, not the file itself). */
public final class ResumeRepo {
    private final Database db;

    public ResumeRepo(Database db) {
        this.db = db;
    }

    private static final Database.RowMapper<Resume> MAPPER = rs -> new Resume(
            rs.getInt("id"), rs.getInt("user_id"), rs.getString("filename"), rs.getString("resume_text"),
            Rs.objectList(rs, "extracted"), Rs.time(rs, "uploaded_at"));

    public int insert(int userId, String filename, String text, List<?> extracted) {
        return db.insert("INSERT INTO resumes (user_id, filename, resume_text, extracted, uploaded_at) "
                + "VALUES (?, ?, ?, ?, ?)", userId, filename, text, Json.stringify(extracted), Times.now());
    }

    public List<Resume> forUser(int userId) {
        return db.query("SELECT * FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC, id DESC", MAPPER, userId);
    }

    public Optional<Resume> find(int id) {
        return db.queryOne("SELECT * FROM resumes WHERE id = ?", MAPPER, id);
    }

    public long count() { return db.count("SELECT COUNT(*) FROM resumes"); }
}
