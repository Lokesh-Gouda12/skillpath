package com.skillpath.web;

import com.skillpath.config.Config;
import com.skillpath.util.Json;
import com.skillpath.util.JsonException;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * The HTTP server (JDK built-in). For every request it: reads the body, handles CORS,
 * asks the Router for the right Handler, and turns the result (or any error) into JSON.
 */
public final class WebServer {
    private final Config config;
    private final Router router;
    private HttpServer server;

    public WebServer(Config config, Router router) {
        this.config = config;
        this.router = router;
    }

    public void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress(config.port), 0); // 0.0.0.0, all network cards
        server.createContext("/", this::handle);
        server.setExecutor(Executors.newFixedThreadPool(16)); // 16 requests at the same time
        server.start();
    }

    public void stop() {
        if (server != null) server.stop(0);
    }

    // ================================================================== one request
    private void handle(HttpExchange ex) throws IOException {
        long started = System.nanoTime();
        int status = 500;
        String method = ex.getRequestMethod();
        String path = ex.getRequestURI().getPath();
        try {
            addCorsHeaders(ex);
            if (method.equals("OPTIONS")) { // browser "preflight" check
                status = 204;
                ex.sendResponseHeaders(204, -1);
                return;
            }

            Request request = buildRequest(ex, method.equals("HEAD") ? "GET" : method);
            Response response = router.dispatch(request);
            status = response.status();
            send(ex, status, response.body(), method.equals("HEAD"));

        } catch (ApiException e) {
            status = e.status();
            send(ex, status, Json.obj("detail", e.detail()), method.equals("HEAD"));
        } catch (JsonException e) {
            status = 422;
            send(ex, status, Json.obj("detail", e.getMessage()), false);
        } catch (Exception e) {
            e.printStackTrace();
            status = 500;
            send(ex, status, Json.obj("detail", "Internal server error"), false);
        } finally {
            long ms = (System.nanoTime() - started) / 1_000_000;
            System.out.println(method + " " + path + " -> " + status + " (" + ms + " ms)");
            ex.close();
        }
    }

    private Request buildRequest(HttpExchange ex, String method) throws IOException {
        long maxBytes = (config.maxResumeMb + 1L) * 1024 * 1024;
        byte[] body = ex.getRequestBody().readNBytes((int) maxBytes + 1);
        if (body.length > maxBytes) {
            throw new ApiException(413, "File too large (max " + config.maxResumeMb + " MB)");
        }

        Map<String, String> headers = new HashMap<>();
        ex.getRequestHeaders().forEach((k, v) -> headers.put(k.toLowerCase(), v.get(0)));

        return new Request(method, ex.getRequestURI().getPath(),
                parseQuery(ex.getRequestURI().getRawQuery()), headers, body);
    }

    /** "a=1&b=two%20words" -> {a=1, b="two words"} */
    public static Map<String, String> parseQuery(String raw) {
        Map<String, String> out = new HashMap<>();
        if (raw == null || raw.isEmpty()) return out;
        for (String pair : raw.split("&")) {
            int eq = pair.indexOf('=');
            String key = URLDecoder.decode(eq < 0 ? pair : pair.substring(0, eq), StandardCharsets.UTF_8);
            String value = eq < 0 ? "" : URLDecoder.decode(pair.substring(eq + 1), StandardCharsets.UTF_8);
            out.putIfAbsent(key, value);
        }
        return out;
    }

    // ================================================================== responses
    private void send(HttpExchange ex, int status, Object body, boolean headOnly) throws IOException {
        byte[] bytes = Json.stringify(body).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        if (headOnly) {
            ex.sendResponseHeaders(status, -1);
            return;
        }
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(bytes);
        }
    }

    /** CORS lets the website (on another address) call this API from the browser. */
    private void addCorsHeaders(HttpExchange ex) {
        String origin = ex.getRequestHeaders().getFirst("Origin");
        List<String> allowed = config.corsOrigins;
        if (origin != null && (allowed.contains("*") || allowed.contains(origin))) {
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", origin);
            ex.getResponseHeaders().set("Vary", "Origin");
        }
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Authorization, Content-Type");
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Max-Age", "600");
    }
}
