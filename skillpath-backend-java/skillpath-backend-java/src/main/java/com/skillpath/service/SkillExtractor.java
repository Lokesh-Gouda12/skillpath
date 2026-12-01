package com.skillpath.service;

import com.skillpath.model.Models.Skill;
import com.skillpath.util.Json;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resume intelligence: finds which known skills a resume mentions.
 * For every skill we search its name and its aliases with a boundary-aware pattern, so
 * "C++", "Node.js" and "C#" work and "java" does not match inside "javascript".
 * More mentions => higher estimated level (still unverified until the student takes a test).
 */
public final class SkillExtractor {
    private SkillExtractor() {}

    public static List<Map<String, Object>> extract(String text, List<Skill> skills) {
        List<Map<String, Object>> found = new ArrayList<>();
        for (Skill skill : skills) {
            List<String> terms = new ArrayList<>();
            terms.add(skill.name());
            terms.addAll(skill.aliases());

            int mentions = 0;
            for (String term : terms) {
                if (term.isBlank()) continue;
                Pattern p = Pattern.compile("(?<![A-Za-z0-9+#])" + Pattern.quote(term.strip())
                        + "(?![A-Za-z0-9+#])", Pattern.CASE_INSENSITIVE);
                Matcher m = p.matcher(text);
                while (m.find()) mentions++;
            }
            if (mentions > 0) {
                found.add(Json.obj("skill_id", skill.id(), "skill", skill.name(), "category", skill.category(),
                        "mentions", mentions, "estimated_level", mentions >= 3 ? 2 : 1));
            }
        }
        found.sort(Comparator.comparingInt((Map<String, Object> m) -> -(Integer) m.get("mentions")));
        return found;
    }
}
