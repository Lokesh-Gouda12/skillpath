package com.skillpath.controller;

import static com.skillpath.web.Response.ok;

import com.skillpath.util.Json;
import com.skillpath.web.Router;

/** A simple "is the server alive?" page (used by hosting platforms and for demos). */
public final class HealthController {
    public void register(Router r) {
        r.get("/", req -> ok(Json.obj("status", "ok", "app", "SkillPath API", "backend", "Java",
                "javaVersion", System.getProperty("java.version"))));
    }
}
