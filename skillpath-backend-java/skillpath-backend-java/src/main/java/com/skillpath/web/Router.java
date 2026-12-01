package com.skillpath.web;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Maps "METHOD + path pattern" to a Handler.
 * Patterns can contain {name} parts, e.g. "/careers/{role_id}/gap".
 * Routes are tried in the order they were added (so "/careers/roles" must be added
 * before "/careers/{role_id}").
 */
public final class Router {
    private record Route(String method, Pattern regex, List<String> names, Handler handler) {}

    private final List<Route> routes = new ArrayList<>();

    public void get(String pattern, Handler h) { add("GET", pattern, h); }
    public void post(String pattern, Handler h) { add("POST", pattern, h); }
    public void put(String pattern, Handler h) { add("PUT", pattern, h); }
    public void patch(String pattern, Handler h) { add("PATCH", pattern, h); }
    public void delete(String pattern, Handler h) { add("DELETE", pattern, h); }

    private void add(String method, String pattern, Handler handler) {
        List<String> names = new ArrayList<>();
        Matcher m = Pattern.compile("\\{(\\w+)}").matcher(pattern);
        StringBuilder regex = new StringBuilder("^");
        int last = 0;
        while (m.find()) {
            regex.append(Pattern.quote(pattern.substring(last, m.start()))).append("([^/]+)");
            names.add(m.group(1));
            last = m.end();
        }
        regex.append(Pattern.quote(pattern.substring(last))).append("$");
        routes.add(new Route(method, Pattern.compile(regex.toString()), names, handler));
    }

    public Response dispatch(Request request) throws Exception {
        String path = request.path.length() > 1 && request.path.endsWith("/")
                ? request.path.substring(0, request.path.length() - 1) : request.path;
        boolean pathExists = false;

        for (Route route : routes) {
            Matcher m = route.regex.matcher(path);
            if (!m.matches()) continue;
            pathExists = true;
            if (!route.method.equals(request.method)) continue;

            Map<String, String> params = new HashMap<>();
            for (int i = 0; i < route.names.size(); i++) {
                params.put(route.names.get(i), java.net.URLDecoder.decode(m.group(i + 1),
                        java.nio.charset.StandardCharsets.UTF_8));
            }
            request.setPathParams(params);
            return route.handler.handle(request);
        }
        throw pathExists ? new ApiException(405, "Method Not Allowed") : new ApiException(404, "Not Found");
    }
}
