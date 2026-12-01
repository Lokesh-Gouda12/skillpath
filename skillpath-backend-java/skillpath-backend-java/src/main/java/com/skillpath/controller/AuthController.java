package com.skillpath.controller;

import static com.skillpath.web.Response.created;
import static com.skillpath.web.Response.ok;

import com.skillpath.model.Models.User;
import com.skillpath.util.Json;
import com.skillpath.util.Passwords;
import com.skillpath.web.ApiException;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import com.skillpath.web.WebServer;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/** Module 1: register, log in, who am I, change password. */
public final class AuthController {
    private final AppContext app;

    public AuthController(AppContext app) {
        this.app = app;
    }

    public void register(Router r) {
        r.post("/auth/register", this::register);
        r.post("/auth/login", this::login);
        r.post("/auth/token", this::tokenForm);
        r.get("/auth/me", app.auth.user(req -> ok(Views.user(req.user))));
        r.post("/auth/change-password", app.auth.user(this::changePassword));
    }

    private Response register(Request req) {
        Validation v = new Validation(req.json());
        String email = v.email("email");
        String password = v.string("password", 8, 72, true);
        String fullName = v.string("full_name", 2, 100, true);
        v.check();

        if (app.users.findByEmail(email).isPresent()) throw ApiException.conflict("Email already registered");

        int id = app.users.createUser(email, Passwords.hash(password), fullName.strip(), "student");
        app.users.log(id, "register");
        return created(Views.token(app.users.findById(id).orElseThrow(), app.config));
    }

    /** JSON login, used by the website. */
    private Response login(Request req) {
        Validation v = new Validation(req.json());
        String email = v.email("email");
        String password = v.string("password", 0, 10_000, true);
        v.check();
        return ok(doLogin(email, password));
    }

    /** Form login (username + password), used by API testing tools. */
    private Response tokenForm(Request req) {
        Map<String, String> form = WebServer.parseQuery(new String(req.body(), StandardCharsets.UTF_8));
        String username = form.getOrDefault("username", "");
        String password = form.getOrDefault("password", "");
        return ok(doLogin(username.toLowerCase(), password));
    }

    private Map<String, Object> doLogin(String email, String password) {
        User user = app.users.findByEmail(email).orElse(null);
        if (user == null || !Passwords.verify(password, user.hashedPassword())) {
            throw ApiException.unauthorized("Incorrect email or password");
        }
        if (!user.active()) throw ApiException.forbidden("This account has been disabled");

        app.users.touchLogin(user.id());
        app.users.log(user.id(), "login");
        return Views.token(user, app.config);
    }

    private Response changePassword(Request req) {
        Validation v = new Validation(req.json());
        String oldPassword = v.string("old_password", 0, 10_000, true);
        String newPassword = v.string("new_password", 8, 72, true);
        v.check();

        if (!Passwords.verify(oldPassword, req.user.hashedPassword())) {
            throw ApiException.badRequest("Old password is incorrect");
        }
        app.users.updatePassword(req.user.id(), Passwords.hash(newPassword));
        return ok(Json.obj("message", "Password updated"));
    }
}
