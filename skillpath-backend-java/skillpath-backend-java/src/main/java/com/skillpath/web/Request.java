package com.skillpath.web;

import com.skillpath.model.Models;
import com.skillpath.util.Json;
import com.skillpath.util.JsonException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Everything about one incoming HTTP request. */
public final class Request {
    public final String method;
    public final String path;
    private final Map<String, String> query;
    private final Map<String, String> headers; // keys are lower-case
    private final byte[] body;
    private final Map<String, String> pathParams = new HashMap<>();
    private Map<String, Object> jsonCache;

    /** Set by the Auth wrapper for protected endpoints. */
    public Models.User user;

    public Request(String method, String path, Map<String, String> query,
                   Map<String, String> headers, byte[] body) {
        this.method = method;
        this.path = path;
        this.query = query;
        this.headers = headers;
        this.body = body;
    }

    void setPathParams(Map<String, String> params) {
        pathParams.putAll(params);
    }

    public String header(String name) { return headers.get(name.toLowerCase()); }
    public byte[] body() { return body; }

    // ------------------------------------------------------------------ path and query values
    public int pathInt(String name) {
        try {
            return Integer.parseInt(pathParams.get(name));
        } catch (NumberFormatException e) {
            throw new ApiException(422, List.of(Json.obj("loc", List.of("path", name),
                    "msg", "Input should be a valid integer")));
        }
    }

    public String pathString(String name) { return pathParams.get(name); }

    public String query(String name) { return query.get(name); }

    public Integer queryInt(String name, Integer fallback, Integer min, Integer max) {
        String raw = query.get(name);
        if (raw == null) return fallback;
        int v;
        try {
            v = Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw Validation.queryError(name, "Input should be a valid integer");
        }
        if (min != null && v < min) throw Validation.queryError(name, "Input should be greater than or equal to " + min);
        if (max != null && v > max) throw Validation.queryError(name, "Input should be less than or equal to " + max);
        return v;
    }

    public boolean queryBool(String name, boolean fallback) {
        String raw = query.get(name);
        if (raw == null) return fallback;
        return switch (raw.trim().toLowerCase()) {
            case "true", "1", "yes", "on" -> true;
            case "false", "0", "no", "off" -> false;
            default -> throw Validation.queryError(name, "Input should be a valid boolean");
        };
    }

    // ------------------------------------------------------------------ body
    /** The body parsed as a JSON object. Throws HTTP 422 when missing or invalid. */
    @SuppressWarnings("unchecked")
    public Map<String, Object> json() {
        if (jsonCache != null) return jsonCache;
        if (body.length == 0) throw bodyError("Field required");
        Object parsed;
        try {
            parsed = Json.parse(new String(body, java.nio.charset.StandardCharsets.UTF_8));
        } catch (JsonException e) {
            throw bodyError("JSON decode error");
        }
        if (!(parsed instanceof Map<?, ?>)) throw bodyError("Input should be a valid dictionary");
        jsonCache = (Map<String, Object>) parsed;
        return jsonCache;
    }

    /** The body parsed as a JSON list (used by bulk upload). */
    @SuppressWarnings("unchecked")
    public List<Object> jsonList() {
        if (body.length == 0) throw bodyError("Field required");
        Object parsed;
        try {
            parsed = Json.parse(new String(body, java.nio.charset.StandardCharsets.UTF_8));
        } catch (JsonException e) {
            throw bodyError("JSON decode error");
        }
        if (!(parsed instanceof List<?>)) throw bodyError("Input should be a valid list");
        return (List<Object>) parsed;
    }

    private static ApiException bodyError(String msg) {
        return new ApiException(422, List.of(Json.obj("loc", List.of("body"), "msg", msg)));
    }
}
