package com.skillpath.controller;

import static com.skillpath.web.Response.created;
import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.Resume;
import com.skillpath.model.Models.Skill;
import com.skillpath.service.ResumeReader;
import com.skillpath.service.SkillExtractor;
import com.skillpath.util.Json;
import com.skillpath.web.ApiException;
import com.skillpath.web.Multipart;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Module 2: resume intelligence. Upload a file, find the skills in it. */
public final class ResumeController {
    private final AppContext app;

    public ResumeController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.post("/resume/upload", app.auth.user(this::upload));
        r.get("/resume", app.auth.user(this::list));
        r.get("/resume/{resume_id}", app.auth.user(this::detail));
    }

    /** Upload PDF/DOCX/TXT -> extract skills -> optionally add them to the profile (as UNVERIFIED). */
    private Response upload(Request req) {
        boolean apply = req.queryBool("apply", true);
        Multipart.Part file = Multipart.parse(req.header("Content-Type"), req.body()).get("file");
        if (file == null) {
            throw new ApiException(422, List.of(Json.obj("loc", List.of("body", "file"), "msg", "Field required")));
        }
        if (file.data().length > app.config.maxResumeMb * 1024L * 1024L) {
            throw new ApiException(413, "File too large (max " + app.config.maxResumeMb + " MB)");
        }

        String filename = file.filename() == null ? "" : file.filename();
        String text = ResumeReader.readText(filename, file.data());
        if (text.strip().length() < 30) {
            throw ApiException.badRequest("No readable text found (scanned image PDFs are not supported yet).");
        }

        List<Skill> skills = new ArrayList<>();
        for (Skill s : app.catalog.skillsById().values()) if (s.active()) skills.add(s);
        List<Map<String, Object>> found = SkillExtractor.extract(text, skills);

        int userId = req.user.id();
        int[] added = {0};
        int resumeId = app.db.transaction(() -> {
            if (apply) {
                Map<Integer, Integer> existing = app.userSkills.levels(userId);
                for (Map<String, Object> f : found) {
                    int skillId = (Integer) f.get("skill_id");
                    if (!existing.containsKey(skillId)) { // never overwrite skills the student already has
                        app.userSkills.addFromResume(userId, skillId, (Integer) f.get("estimated_level"));
                        added[0]++;
                    }
                }
            }
            int id = app.resumes.insert(userId, filename.isEmpty() ? "resume" : filename,
                    text.length() > 50_000 ? text.substring(0, 50_000) : text, found);
            app.users.log(userId, "resume_upload");
            return id;
        });

        return created(Json.obj("resume_id", resumeId, "skills_found", found.size(), "new_skills_added", added[0],
                "extracted", found, "profile_skills", Views.userSkills(app.userSkills.forUser(userId))));
    }

    private Response list(Request req) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Resume r : app.resumes.forUser(req.user.id())) {
            out.add(Json.obj("id", r.id(), "filename", r.filename(), "uploaded_at", r.uploadedAt(),
                    "skills_found", r.extracted().size()));
        }
        return ok(out);
    }

    private Response detail(Request req) {
        Resume r = app.resumes.find(req.pathInt("resume_id")).orElse(null);
        if (r == null || r.userId() != req.user.id()) throw ApiException.notFound("Resume");
        return ok(Json.obj("id", r.id(), "filename", r.filename(), "uploaded_at", r.uploadedAt(),
                "extracted", r.extracted()));
    }
}
