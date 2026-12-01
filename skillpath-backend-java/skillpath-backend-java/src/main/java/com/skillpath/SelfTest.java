package com.skillpath;

import com.skillpath.config.Config;
import com.skillpath.model.Models.Requirement;
import com.skillpath.model.Models.Role;
import com.skillpath.model.Models.RoleFull;
import com.skillpath.model.Models.Skill;
import com.skillpath.service.Engine;
import com.skillpath.service.SkillExtractor;
import com.skillpath.util.Json;
import com.skillpath.util.JsonException;
import com.skillpath.util.Jwt;
import com.skillpath.util.Passwords;
import com.skillpath.web.ApiException;
import com.skillpath.web.Multipart;
import com.skillpath.web.Request;
import com.skillpath.web.Response;
import com.skillpath.web.Router;
import com.skillpath.web.Validation;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Quick checks that need no test library and no database:
 *     java -cp "out;lib/*" com.skillpath.SelfTest        (Windows)
 *     java -cp "out:lib/*" com.skillpath.SelfTest        (Linux / Mac)
 */
public final class SelfTest {
    private static int passed = 0;
    private static int failed = 0;

    private static void check(String name, boolean ok) {
        System.out.println((ok ? "PASS  " : "FAIL  ") + name);
        if (ok) passed++;
        else failed++;
    }

    private static boolean throwsApi(Runnable r, int status) {
        try {
            r.run();
            return false;
        } catch (ApiException e) {
            return e.status() == status;
        }
    }

    public static void main(String[] args) throws Exception {
        json();
        security();
        config();
        multipart();
        engine();
        extractor();
        validation();
        router();

        System.out.println("\n" + passed + " passed, " + failed + " failed");
        System.out.println(failed == 0 ? "ALL TESTS PASSED" : "SOME TESTS FAILED");
        if (failed > 0) System.exit(1);
    }

    // ------------------------------------------------------------------ JSON
    private static void json() {
        Object parsed = Json.parse("{\"a\": [1, 2.5, \"x\\n\\u0041\", true, null], \"b\": {\"c\": -7}}");
        check("json: round trip", Json.stringify(parsed).equals("{\"a\":[1,2.5,\"x\\nA\",true,null],\"b\":{\"c\":-7}}"));
        check("json: whole numbers stay integers", Json.stringify(Json.parse("[100]")).equals("[100]"));
        boolean bad = false;
        try { Json.parse("{not json"); } catch (JsonException e) { bad = true; }
        check("json: bad text is rejected", bad);
        check("json: rounding ties like Python", Json.round1(0.25) == 0.2 && Json.round1(55.94) == 55.9);
    }

    // ------------------------------------------------------------------ passwords and tokens
    private static void security() {
        String h1 = Passwords.hash("Secret#123"), h2 = Passwords.hash("Secret#123");
        check("password: verifies", Passwords.verify("Secret#123", h1));
        check("password: wrong one fails", !Passwords.verify("secret#123", h1));
        check("password: random salt per user", !h1.equals(h2));

        String token = Jwt.create(42, "student", "key-one", 60);
        check("jwt: valid token gives user id", Jwt.verifyAndGetUserId(token, "key-one") == 42);
        check("jwt: wrong secret rejected", Jwt.verifyAndGetUserId(token, "key-two") == -1);
        check("jwt: tampered token rejected", Jwt.verifyAndGetUserId(token.substring(0, token.length() - 2) + "xx", "key-one") == -1);
        check("jwt: expired token rejected", Jwt.verifyAndGetUserId(Jwt.create(42, "student", "key-one", -1), "key-one") == -1);
        check("jwt: garbage rejected", Jwt.verifyAndGetUserId("not-a-token", "key-one") == -1);
    }

    // ------------------------------------------------------------------ database url
    private static void config() {
        String[] neon = Config.parseDatabaseUrl("postgresql://neondb_owner:p%40ss@ep-x-pooler.c-3.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
        check("config: neon url -> jdbc", neon[0].equals("jdbc:postgresql://ep-x-pooler.c-3.aws.neon.tech:5432/neondb?sslmode=require"));
        check("config: user and decoded password", neon[1].equals("neondb_owner") && neon[2].equals("p@ss"));
        check("config: postgres:// also works", Config.parseDatabaseUrl("postgres://u:p@h:6543/db")[0].equals("jdbc:postgresql://h:6543/db"));
        check("config: empty -> local H2 file", Config.parseDatabaseUrl("")[0].startsWith("jdbc:h2:file:"));
        check("config: jdbc url used as is", Config.parseDatabaseUrl("jdbc:h2:mem:x")[0].equals("jdbc:h2:mem:x"));
    }

    // ------------------------------------------------------------------ file upload parsing
    private static void multipart() {
        String body = "--XYZ\r\nContent-Disposition: form-data; name=\"file\"; filename=\"cv.txt\"\r\n"
                + "Content-Type: text/plain\r\n\r\nHello resume\r\nline two\r\n--XYZ--\r\n";
        Map<String, Multipart.Part> parts = Multipart.parse("multipart/form-data; boundary=XYZ",
                body.getBytes(StandardCharsets.UTF_8));
        Multipart.Part p = parts.get("file");
        check("multipart: finds the file", p != null && "cv.txt".equals(p.filename()));
        check("multipart: file content is exact", p != null && new String(p.data(), StandardCharsets.UTF_8).equals("Hello resume\r\nline two"));
        check("multipart: non-multipart gives nothing", Multipart.parse("application/json", new byte[0]).isEmpty());
    }

    // ------------------------------------------------------------------ matching engine
    private static RoleFull analyst() {
        Role role = new Role(1, "Data Analyst", "Insights", 85, 6.5, true);
        return new RoleFull(role, List.of(
                new Requirement(1, 1, 10, "SQL", "Databases", true, 3, 5),
                new Requirement(2, 1, 11, "Python", "Programming", true, 2, 5),
                new Requirement(3, 1, 12, "Old Tool", "Tools", false, 2, 5))); // inactive skill is ignored
    }

    private static void engine() {
        RoleFull r = analyst();
        check("engine: no skills -> 0%", Engine.match(r, Map.of()) == 0.0);
        check("engine: everything met -> 100%", Engine.match(r, Map.of(10, 3, 11, 2)) == 100.0);
        check("engine: half level gives half credit", Engine.match(r, Map.of(10, 3, 11, 1)) == 75.0);
        check("engine: inactive skills do not count", Engine.match(r, Map.of(10, 3, 11, 2, 12, 0)) == 100.0);

        Map<String, Object> gap = Engine.gap(r, Map.of(10, 1));
        @SuppressWarnings("unchecked")
        Map<String, Object> summary = (Map<String, Object>) gap.get("summary");
        check("engine: gap summary", (int) summary.get("partial") == 1 && (int) summary.get("missing") == 1 && (int) summary.get("met") == 0);

        Role other = new Role(2, "Other", "", 99, null, true);
        RoleFull weak = new RoleFull(other, List.of(new Requirement(9, 2, 10, "SQL", "Databases", true, 3, 5)));
        List<Map<String, Object>> ranked = Engine.recommend(List.of(weak, r), Map.of(10, 3), 5);
        check("engine: best match ranked first", ranked.get(0).get("title").equals("Other"));

        // prerequisites are planned BEFORE the skills that need them
        Map<Integer, Skill> skills = new HashMap<>();
        skills.put(1, new Skill(1, "Python", "Programming", List.of(), true));
        skills.put(2, new Skill(2, "Pandas", "Data", List.of(), true));
        Role pr = new Role(3, "Analyst", "", 50, null, true);
        RoleFull needsPandas = new RoleFull(pr, List.of(new Requirement(1, 3, 2, "Pandas", "Data", true, 2, 4)));
        List<Engine.PlanStep> plan = Engine.planRoadmap(needsPandas, Map.of(), skills, Map.of(2, List.of(1)));
        check("engine: roadmap puts prerequisite first",
                plan.size() == 2 && plan.get(0).skill.name().equals("Python") && plan.get(0).reason.equals("prerequisite")
                        && plan.get(1).skill.name().equals("Pandas") && plan.get(1).reason.equals("gap"));
        check("engine: known prerequisite is skipped",
                Engine.planRoadmap(needsPandas, Map.of(1, 1), skills, Map.of(2, List.of(1))).size() == 1);
    }

    // ------------------------------------------------------------------ resume skill finder
    private static void extractor() {
        List<Skill> skills = List.of(
                new Skill(1, "Java", "Programming", List.of(), true),
                new Skill(2, "JavaScript", "Programming", List.of("js"), true),
                new Skill(3, "C++", "Programming", List.of(), true),
                new Skill(4, "Node.js", "Web", List.of("node"), true));
        List<Map<String, Object>> found = SkillExtractor.extract("I know JavaScript and C++, plus node. Some js too.", skills);
        List<String> names = found.stream().map(m -> (String) m.get("skill")).toList();
        check("extractor: java does not match inside javascript", !names.contains("Java"));
        check("extractor: finds C++, JavaScript and Node.js", names.containsAll(List.of("C++", "JavaScript", "Node.js")));
        check("extractor: aliases are counted", (int) found.stream().filter(m -> m.get("skill").equals("JavaScript")).findFirst().get().get("mentions") == 2);
    }

    // ------------------------------------------------------------------ request checking
    private static void validation() {
        Validation v = new Validation(Json.obj("email", "not-an-email", "password", "short", "level", 9L));
        v.email("email");
        v.string("password", 8, 72, true);
        v.integer("level", 1, 3, true, 1);
        check("validation: collects all problems and answers 422", throwsApi(v::check, 422));

        Validation ok = new Validation(Json.obj("email", " A@B.com ", "level", 2L));
        check("validation: email is trimmed and lower-cased", "a@b.com".equals(ok.email("email")));
    }

    // ------------------------------------------------------------------ URL routing
    private static void router() throws Exception {
        Router router = new Router();
        router.get("/careers/roles", r -> Response.ok("list"));
        router.get("/careers/{role_id}", r -> Response.ok("role " + r.pathInt("role_id")));
        router.post("/careers/{role_id}/what-if", r -> Response.ok("whatif"));

        check("router: fixed path wins over {id}", router.dispatch(req("GET", "/careers/roles")).body().equals("list"));
        check("router: path parameter is read", router.dispatch(req("GET", "/careers/7")).body().equals("role 7"));
        check("router: trailing slash is fine", router.dispatch(req("GET", "/careers/7/")).body().equals("role 7"));
        check("router: unknown path -> 404", throwsApiChecked(router, req("GET", "/nope"), 404));
        check("router: wrong method -> 405", throwsApiChecked(router, req("DELETE", "/careers/7"), 405));
        check("router: bad number -> 422", throwsApiChecked(router, req("GET", "/careers/abc"), 422));
    }

    private static Request req(String method, String path) {
        return new Request(method, path, new HashMap<>(), new HashMap<>(), new byte[0]);
    }

    private static boolean throwsApiChecked(Router router, Request r, int status) throws Exception {
        try {
            router.dispatch(r);
            return false;
        } catch (ApiException e) {
            return e.status() == status;
        }
    }
}
