package com.skillpath.controller;

import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.RoadmapItem;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.util.List;

/** Module 6: the personalized learning roadmap. */
public final class RoadmapController {
    private final AppContext app;

    public RoadmapController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.post("/roadmap/{role_id}/generate", app.auth.user(this::generate));
        r.get("/roadmap", app.auth.user(this::current));
        r.patch("/roadmap/items/{item_id}", app.auth.user(this::updateItem));
    }

    private RoleFull role(int id) {
        return app.catalog.fullRole(id).orElseThrow(() -> ApiException.notFound("Role"));
    }

    /** Builds (or rebuilds) the learning path for a role. Progress on existing steps is kept. */
    private Response generate(Request req) {
        boolean setAsTarget = req.queryBool("set_as_target", true);
        RoleFull role = role(req.pathInt("role_id"));
        if (!role.role().active()) throw ApiException.badRequest("This role is not available");

        int userId = req.user.id();
        app.roadmapService.generate(userId, role, app.userSkills.levels(userId));
        if (setAsTarget) app.users.setTargetRole(userId, role.role().id());
        app.users.log(userId, "generate_roadmap");
        return ok(app.roadmapService.view(userId, role));
    }

    private Response current(Request req) {
        Integer roleId = req.queryInt("role_id", null, null, null);
        if (roleId == null) roleId = app.users.profileOf(req.user.id()).targetRoleId();
        if (roleId == null) throw new ApiException(404, "No target role selected yet");
        return ok(app.roadmapService.view(req.user.id(), role(roleId)));
    }

    private Response updateItem(Request req) {
        Validation v = new Validation(req.json());
        String status = v.oneOf("status", List.of("todo", "in_progress", "done"), true, null);
        v.check();

        RoadmapItem item = app.roadmap.find(req.pathInt("item_id")).orElse(null);
        if (item == null || item.userId() != req.user.id()) throw ApiException.notFound("Roadmap item");

        app.roadmap.setStatus(item.id(), status);
        app.users.log(req.user.id(), "roadmap_" + status);
        return ok(app.roadmapService.view(req.user.id(), role(item.roleId())));
    }
}
