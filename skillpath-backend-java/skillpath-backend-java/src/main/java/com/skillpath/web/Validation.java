package com.skillpath.web;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Checks the fields of a JSON request body and collects every problem, then answers with
 * HTTP 422 and a list like  [{"loc":["body","email"],"msg":"..."}]  (the website shows these).
 */
public final class Validation {
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final Map<String, Object> body;
    private final List<Object> errors;
    private final List<Object> prefix; // where this body sits inside the request, e.g. ["skills", 2]

    public Validation(Map<String, Object> body) {
        this(body, new ArrayList<>(), List.of());
    }

    private Validation(Map<String, Object> body, List<Object> errors, List<Object> prefix) {
        this.body = body;
        this.errors = errors;
        this.prefix = prefix;
    }

    /** Validates an object nested inside this one (e.g. item 2 of "skills"); errors are shared. */
    public Validation child(Map<String, Object> childBody, Object... path) {
        List<Object> newPrefix = new ArrayList<>(prefix);
        newPrefix.addAll(List.of(path));
        return new Validation(childBody, errors, newPrefix);
    }

    public boolean has(String field) {
        return body.containsKey(field);
    }

    public Object raw(String field) {
        return body.get(field);
    }

    // ------------------------------------------------------------------ text
    /** @return the string, or null when absent/null (and not required). */
    public String string(String field, int min, int max, boolean required) {
        Object v = body.get(field);
        if (v == null) {
            if (required) error(field, "Field required");
            return null;
        }
        if (!(v instanceof String s)) {
            error(field, "Input should be a valid string");
            return null;
        }
        if (s.length() < min) error(field, "String should have at least " + min + " characters");
        if (s.length() > max) error(field, "String should have at most " + max + " characters");
        return s;
    }

    public String email(String field) {
        String s = string(field, 3, 255, true);
        if (s != null && !EMAIL.matcher(s.trim()).matches()) {
            error(field, "value is not a valid email address");
            return null;
        }
        return s == null ? null : s.trim().toLowerCase();
    }

    public String oneOf(String field, List<String> allowed, boolean required, String fallback) {
        Object v = body.get(field);
        if (v == null) {
            if (required) error(field, "Field required");
            return fallback;
        }
        if (!(v instanceof String s) || !allowed.contains(s)) {
            error(field, "Input should be one of: " + String.join(", ", allowed));
            return fallback;
        }
        return s;
    }

    // ------------------------------------------------------------------ numbers and booleans
    public Integer integer(String field, Integer min, Integer max, boolean required, Integer fallback) {
        Object v = body.get(field);
        if (v == null) {
            if (required) error(field, "Field required");
            return fallback;
        }
        if (!(v instanceof Number n) || n.doubleValue() != Math.rint(n.doubleValue())) {
            error(field, "Input should be a valid integer");
            return fallback;
        }
        int i = n.intValue();
        if (min != null && i < min) error(field, "Input should be greater than or equal to " + min);
        if (max != null && i > max) error(field, "Input should be less than or equal to " + max);
        return i;
    }

    public Double number(String field, Double min, boolean required, Double fallback) {
        Object v = body.get(field);
        if (v == null) {
            if (required) error(field, "Field required");
            return fallback;
        }
        if (!(v instanceof Number n)) {
            error(field, "Input should be a valid number");
            return fallback;
        }
        if (min != null && n.doubleValue() <= min) error(field, "Input should be greater than " + min);
        return n.doubleValue();
    }

    public boolean bool(String field, boolean fallback) {
        Object v = body.get(field);
        if (v == null) return fallback;
        if (!(v instanceof Boolean b)) {
            error(field, "Input should be a valid boolean");
            return fallback;
        }
        return b;
    }

    // ------------------------------------------------------------------ lists
    @SuppressWarnings("unchecked")
    public List<Object> list(String field, boolean required) {
        Object v = body.get(field);
        if (v == null) {
            if (required) error(field, "Field required");
            return List.of();
        }
        if (!(v instanceof List<?>)) {
            error(field, "Input should be a valid list");
            return List.of();
        }
        return (List<Object>) v;
    }

    public List<Integer> intList(String field) {
        List<Integer> out = new ArrayList<>();
        for (Object o : list(field, false)) {
            if (o instanceof Number n && n.doubleValue() == Math.rint(n.doubleValue())) out.add(n.intValue());
            else error(field, "Every item must be an integer");
        }
        return out;
    }

    public List<String> stringList(String field) {
        List<String> out = new ArrayList<>();
        for (Object o : list(field, false)) {
            if (o instanceof String s) out.add(s);
            else error(field, "Every item must be text");
        }
        return out;
    }

    // ------------------------------------------------------------------ errors
    public void error(String field, String message) {
        List<Object> loc = new ArrayList<>();
        loc.add("body");
        loc.addAll(prefix);
        loc.add(field);
        errors.add(com.skillpath.util.Json.obj("loc", loc, "msg", message));
    }

    /** Call after reading all fields: throws HTTP 422 if anything was wrong. */
    public void check() {
        if (!errors.isEmpty()) throw new ApiException(422, errors);
    }

    public static ApiException queryError(String name, String message) {
        return new ApiException(422, List.of(com.skillpath.util.Json.obj("loc", List.of("query", name), "msg", message)));
    }
}
