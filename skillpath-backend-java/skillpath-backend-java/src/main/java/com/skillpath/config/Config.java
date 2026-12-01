package com.skillpath.config;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * All settings in one place. Values come from environment variables, or from a ".env" file
 * in the working folder (environment variables win). Every setting has a safe default
 * so the app starts with zero configuration on a developer laptop.
 */
public final class Config {
    private final Map<String, String> values = new HashMap<>();

    public final int port;
    public final String secretKey;
    public final int tokenMinutes;
    public final String adminEmail;
    public final String adminPassword;
    public final List<String> corsOrigins;
    public final int maxResumeMb;

    /** JDBC settings, already converted from whatever DATABASE_URL looked like. */
    public final String jdbcUrl;
    public final String dbUser;
    public final String dbPassword;
    public final boolean usingPostgres;

    public Config() {
        loadDotEnv(Path.of(".env"));
        System.getenv().forEach(values::put); // real environment variables override .env

        port = Integer.parseInt(get("PORT", "8000"));
        secretKey = get("SECRET_KEY", "dev-only-secret-change-this-before-deploying-123456");
        tokenMinutes = Integer.parseInt(get("ACCESS_TOKEN_EXPIRE_MINUTES", String.valueOf(60 * 24)));
        adminEmail = get("ADMIN_EMAIL", "admin@skillpath.com").toLowerCase();
        adminPassword = get("ADMIN_PASSWORD", "Admin@12345");
        maxResumeMb = Integer.parseInt(get("MAX_RESUME_MB", "5"));

        corsOrigins = new ArrayList<>();
        for (String o : get("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")) {
            if (!o.isBlank()) corsOrigins.add(o.trim());
        }

        String[] db = parseDatabaseUrl(get("DATABASE_URL", ""));
        jdbcUrl = db[0];
        dbUser = db[1];
        dbPassword = db[2];
        usingPostgres = jdbcUrl.startsWith("jdbc:postgresql:");
    }

    public String get(String key, String fallback) {
        String v = values.get(key);
        return v == null || v.isBlank() ? fallback : v.trim();
    }

    // ------------------------------------------------------------------ DATABASE_URL handling
    /**
     * Accepts:  (empty)                      -> local H2 file database, no install needed
     *           jdbc:...                     -> used as is
     *           postgres://user:pw@host/db   -> converted to a JDBC URL (Neon, Render, Supabase...)
     *           postgresql://user:pw@host/db -> same
     * @return {jdbcUrl, user, password}
     */
    public static String[] parseDatabaseUrl(String raw) {
        if (raw.isBlank()) {
            return new String[]{"jdbc:h2:file:./data/skillpath;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;"
                    + "DEFAULT_NULL_ORDERING=HIGH", "sa", ""};
        }
        if (raw.startsWith("jdbc:")) {
            return new String[]{raw, "", ""};
        }
        String normalized = raw.replaceFirst("^postgres(ql)?(\\+\\w+)?://", "postgresql://");
        URI uri = URI.create(normalized);
        String user = "", password = "";
        if (uri.getRawUserInfo() != null) {
            String[] parts = uri.getRawUserInfo().split(":", 2);
            user = URLDecoder.decode(parts[0], StandardCharsets.UTF_8);
            password = parts.length > 1 ? URLDecoder.decode(parts[1], StandardCharsets.UTF_8) : "";
        }
        int port = uri.getPort() == -1 ? 5432 : uri.getPort();
        StringBuilder url = new StringBuilder("jdbc:postgresql://" + uri.getHost() + ":" + port + uri.getRawPath());

        // keep the query string, but drop options the JDBC driver does not understand
        List<String> params = new ArrayList<>();
        if (uri.getRawQuery() != null) {
            for (String p : uri.getRawQuery().split("&")) {
                if (!p.startsWith("channel_binding=")) params.add(p);
            }
        }
        if (!params.isEmpty()) url.append('?').append(String.join("&", params));
        return new String[]{url.toString(), user, password};
    }

    private void loadDotEnv(Path file) {
        if (!Files.exists(file)) return;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                line = line.strip();
                if (line.isEmpty() || line.startsWith("#") || !line.contains("=")) continue;
                int eq = line.indexOf('=');
                String value = line.substring(eq + 1).strip();
                if (value.length() >= 2 && (value.startsWith("\"") && value.endsWith("\"")
                        || value.startsWith("'") && value.endsWith("'"))) {
                    value = value.substring(1, value.length() - 1);
                }
                values.put(line.substring(0, eq).strip(), value);
            }
        } catch (IOException e) {
            System.err.println("Could not read .env: " + e.getMessage());
        }
    }
}
