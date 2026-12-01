package com.skillpath.model;

import java.time.LocalDateTime;
import java.util.List;

/** Plain data holders (Java records) for everything stored in the database. */
public final class Models {
    private Models() {}

    public record User(int id, String email, String hashedPassword, String fullName, String role,
                       boolean active, LocalDateTime createdAt, LocalDateTime lastLogin) {}

    public record Profile(int id, int userId, String education, String college, String branch,
                          Integer gradYear, String bio, String githubUrl, String linkedinUrl,
                          Integer targetRoleId, String passportSlug, boolean passportPublic) {}

    public record Skill(int id, String name, String category, List<String> aliases, boolean active) {}

    public record Role(int id, String title, String description, int demandScore,
                       Double avgSalaryLpa, boolean active) {}

    /** One skill a role asks for, joined with the skill's name for convenience. */
    public record Requirement(int id, int roleId, int skillId, String skillName, String category,
                              boolean skillActive, int requiredLevel, int importance) {}

    /** A role together with all of its requirements. */
    public record RoleFull(Role role, List<Requirement> requirements) {
        /** Requirements whose skill has not been deactivated by an admin. */
        public List<Requirement> activeRequirements() {
            return requirements.stream().filter(Requirement::skillActive).toList();
        }
    }

    public record UserSkill(int id, int userId, int skillId, String skillName, String category,
                            int level, String source, boolean verified, Double scorePct,
                            LocalDateTime updatedAt) {}

    public record Question(int id, int skillId, String skillName, String text, List<String> options,
                           int correctIndex, int difficulty, String explanation, boolean active) {}

    public record Attempt(int id, int userId, int skillId, String skillName, List<Integer> questionIds,
                          Double scorePct, Integer levelAwarded, LocalDateTime startedAt,
                          LocalDateTime submittedAt) {}

    public record Resource(int id, int skillId, String skillName, String title, String url, String type,
                           int level, double durationHours, boolean free, boolean active) {}

    public record RoadmapItem(int id, int userId, int roleId, int skillId, String skillName,
                              String category, int position, int targetLevel, String reason,
                              String status, LocalDateTime completedAt) {}

    public record Flag(int id, int reporterId, String contentType, int contentId, String reason,
                       String status, String adminNote, LocalDateTime createdAt, LocalDateTime reviewedAt) {}

    public record Resume(int id, int userId, String filename, String text, List<Object> extracted,
                         LocalDateTime uploadedAt) {}
}
