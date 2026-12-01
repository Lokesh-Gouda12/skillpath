package com.skillpath.web;

import com.skillpath.config.Config;
import com.skillpath.model.Models;
import com.skillpath.repo.UserRepo;
import com.skillpath.util.Jwt;

/** Wraps endpoints so only logged-in users (or only admins) can reach them. */
public final class Auth {
    private final Config config;
    private final UserRepo users;

    public Auth(Config config, UserRepo users) {
        this.config = config;
        this.users = users;
    }

    /** Endpoint requires a valid login token. */
    public Handler user(Handler next) {
        return request -> {
            request.user = authenticate(request);
            return next.handle(request);
        };
    }

    /** Endpoint requires a logged-in admin. */
    public Handler admin(Handler next) {
        return user(request -> {
            if (!"admin".equals(request.user.role())) {
                throw ApiException.forbidden("Admin access required");
            }
            return next.handle(request);
        });
    }

    private Models.User authenticate(Request request) {
        String header = request.header("Authorization");
        if (header == null || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw ApiException.unauthorized("Not authenticated");
        }
        long userId = Jwt.verifyAndGetUserId(header.substring(7).trim(), config.secretKey);
        if (userId < 0) throw ApiException.unauthorized("Invalid or expired token");

        Models.User user = users.findById((int) userId).orElse(null);
        if (user == null || !user.active()) throw ApiException.unauthorized("User not found or disabled");
        return user;
    }
}
