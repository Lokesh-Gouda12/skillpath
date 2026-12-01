package com.skillpath.controller;

import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.Attempt;
import com.skillpath.model.Models.Question;
import com.skillpath.model.Models.Skill;
import com.skillpath.service.Engine;
import com.skillpath.util.Json;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Module 3: skill tests. Start a quiz, submit answers, get graded, skill gets verified. */
public final class AssessmentController {
    private static final int QUESTIONS_PER_QUIZ = 10;
    private static final int MIN_QUESTIONS = 3;

    private final AppContext app;

    public AssessmentController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.get("/assessments/skills", app.auth.user(this::availableQuizzes));
        r.get("/assessments/history", app.auth.user(this::history));
        r.post("/assessments/attempts/{attempt_id}/submit", app.auth.user(this::submit));
        r.post("/assessments/{skill_id}/start", app.auth.user(this::start));
    }

    /** Skills with enough questions for a quiz, plus the student's best score. */
    private Response availableQuizzes(Request req) {
        Map<Integer, Integer> counts = app.quiz.activeCountsBySkill();
        Map<Integer, Double> best = app.quiz.bestScores(req.user.id());
        List<Map<String, Object>> out = new ArrayList<>();
        for (Skill s : app.catalog.skills(true, null, null)) {
            int n = counts.getOrDefault(s.id(), 0);
            if (n >= MIN_QUESTIONS) {
                out.add(Json.obj("skill_id", s.id(), "skill", s.name(), "category", s.category(),
                        "question_count", n, "best_score", best.get(s.id())));
            }
        }
        return ok(out);
    }

    private Response start(Request req) {
        int skillId = req.pathInt("skill_id");
        Skill skill = app.catalog.skill(skillId).orElseThrow(() -> ApiException.notFound("Skill"));
        List<Question> all = new ArrayList<>(app.quiz.activeForSkill(skillId));
        if (all.size() < MIN_QUESTIONS) throw ApiException.badRequest("Not enough questions for this skill yet");

        Collections.shuffle(all); // random questions each time
        List<Question> picked = all.subList(0, Math.min(QUESTIONS_PER_QUIZ, all.size()));
        List<Integer> ids = new ArrayList<>();
        List<Map<String, Object>> questions = new ArrayList<>();
        for (Question q : picked) {
            ids.add(q.id());
            // correct answers are NEVER sent before the quiz is submitted
            questions.add(Json.obj("id", q.id(), "text", q.text(), "options", q.options(), "difficulty", q.difficulty()));
        }

        int attemptId = app.quiz.startAttempt(req.user.id(), skillId, ids);
        app.users.log(req.user.id(), "quiz_start");
        return ok(Json.obj("attempt_id", attemptId, "skill", skill.name(), "total_questions", picked.size(),
                "questions", questions));
    }

    private Response submit(Request req) {
        Map<String, Object> body = req.json();
        Map<String, Object> answers = readAnswers(body);

        Attempt attempt = app.quiz.attempt(req.pathInt("attempt_id")).orElse(null);
        if (attempt == null || attempt.userId() != req.user.id()) throw ApiException.notFound("Attempt");
        if (attempt.submittedAt() != null) throw ApiException.badRequest("This attempt was already submitted");

        int earned = 0, total = 0, hardTotal = 0, hardCorrect = 0;
        List<Map<String, Object>> review = new ArrayList<>();
        for (Question q : app.quiz.byIds(attempt.questionIds())) {
            Object chosen = answers.get(String.valueOf(q.id()));
            boolean correct = chosen != null && ((Number) chosen).intValue() == q.correctIndex();
            total += q.difficulty();
            if (correct) earned += q.difficulty(); // harder questions are worth more
            if (q.difficulty() == 3) {
                hardTotal++;
                if (correct) hardCorrect++;
            }
            review.add(Json.obj("question_id", q.id(), "text", q.text(), "options", q.options(),
                    "your_answer", chosen, "correct_index", q.correctIndex(), "is_correct", correct,
                    "explanation", q.explanation()));
        }

        double pct = total == 0 ? 0.0 : Json.round1(100.0 * earned / total);
        int level = pct >= 85 ? 3 : pct >= 65 ? 2 : pct >= 40 ? 1 : 0;
        if (level == 3 && hardTotal > 0 && hardCorrect == 0) level = 2; // Advanced needs one hard question right
        final int awarded = level;

        int userId = req.user.id();
        app.db.transaction(() -> {
            app.quiz.finishAttempt(attempt.id(), answers, pct, awarded);
            if (awarded >= 1) { // passing verifies the skill and finishes matching roadmap steps
                app.userSkills.saveVerified(userId, attempt.skillId(), awarded, pct);
                app.roadmap.markDoneUpTo(userId, attempt.skillId(), awarded);
            }
            app.users.log(userId, "quiz_submit");
        });

        return ok(Json.obj("attempt_id", attempt.id(), "skill", attempt.skillName(), "score_percent", pct,
                "level_awarded", awarded, "level_label", Engine.levelLabel(awarded), "verified", awarded >= 1,
                "message", awarded >= 1 ? "Skill verified!" : "Not enough to verify yet - review and retry.",
                "review", review));
    }

    /** {"answers": {"12": 2, "13": 0}} -> checks the shape and returns the inner map. */
    @SuppressWarnings("unchecked")
    private static Map<String, Object> readAnswers(Map<String, Object> body) {
        Object raw = body.get("answers");
        if (!(raw instanceof Map<?, ?>)) {
            throw new ApiException(422, List.of(Json.obj("loc", List.of("body", "answers"),
                    "msg", raw == null ? "Field required" : "Input should be a valid dictionary")));
        }
        Map<String, Object> answers = new LinkedHashMap<>((Map<String, Object>) raw);
        for (Object v : answers.values()) {
            if (!(v instanceof Number n) || n.doubleValue() != Math.rint(n.doubleValue())) {
                throw new ApiException(422, List.of(Json.obj("loc", List.of("body", "answers"),
                        "msg", "Every answer must be an integer")));
            }
        }
        return answers;
    }

    private Response history(Request req) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Attempt a : app.quiz.submitted(req.user.id(), null)) {
            out.add(Json.obj("attempt_id", a.id(), "skill", a.skillName(), "score_percent", a.scorePct(),
                    "level_label", Engine.levelLabel(a.levelAwarded() == null ? 0 : a.levelAwarded()),
                    "submitted_at", a.submittedAt()));
        }
        return ok(out);
    }
}
