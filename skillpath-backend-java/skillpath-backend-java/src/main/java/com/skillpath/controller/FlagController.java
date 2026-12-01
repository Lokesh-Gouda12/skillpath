package com.skillpath.controller;

import static com.skillpath.web.Response.created;

import com.skillpath.util.Json;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.util.List;

/** Students report a wrong question or a bad resource for an admin to review. */
public final class FlagController {
    private final AppContext app;

    public FlagController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.post("/flags", app.auth.user(this::report));
    }

    private Response report(Request req) {
        Validation v = new Validation(req.json());
        String type = v.oneOf("content_type", List.of("question", "resource"), true, null);
        int contentId = v.integer("content_id", null, null, true, 0);
        String reason = v.string("reason", 5, 500, true);
        v.check();

        boolean exists = type.equals("question")
                ? app.quiz.question(contentId).isPresent() : app.resources.find(contentId).isPresent();
        if (!exists) throw ApiException.notFound("Content");

        int id = app.flags.insert(req.user.id(), type, contentId, reason);
        app.users.log(req.user.id(), "flag_content");
        return created(Json.obj("id", id, "status", "pending", "message", "Thanks, an admin will review this."));
    }
}
