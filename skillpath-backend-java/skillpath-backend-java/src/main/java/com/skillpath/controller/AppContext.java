package com.skillpath.controller;

import com.skillpath.config.Config;
import com.skillpath.db.Database;
import com.skillpath.repo.CatalogRepo;
import com.skillpath.repo.FlagRepo;
import com.skillpath.repo.QuizRepo;
import com.skillpath.repo.ResourceRepo;
import com.skillpath.repo.ResumeRepo;
import com.skillpath.repo.RoadmapRepo;
import com.skillpath.repo.StatsRepo;
import com.skillpath.repo.UserRepo;
import com.skillpath.repo.UserSkillRepo;
import com.skillpath.service.RoadmapService;
import com.skillpath.web.Auth;

/** Holds every shared object (settings, database, repositories, services) so controllers can use them. */
public final class AppContext {
    public final Config config;
    public final Database db;
    public final UserRepo users;
    public final CatalogRepo catalog;
    public final UserSkillRepo userSkills;
    public final QuizRepo quiz;
    public final ResourceRepo resources;
    public final RoadmapRepo roadmap;
    public final FlagRepo flags;
    public final ResumeRepo resumes;
    public final StatsRepo stats;
    public final RoadmapService roadmapService;
    public final Auth auth;

    public AppContext(Config config, Database db) {
        this.config = config;
        this.db = db;
        this.users = new UserRepo(db);
        this.catalog = new CatalogRepo(db);
        this.userSkills = new UserSkillRepo(db);
        this.quiz = new QuizRepo(db);
        this.resources = new ResourceRepo(db);
        this.roadmap = new RoadmapRepo(db);
        this.flags = new FlagRepo(db);
        this.resumes = new ResumeRepo(db);
        this.stats = new StatsRepo(db);
        this.roadmapService = new RoadmapService(db, catalog, roadmap, resources, userSkills);
        this.auth = new Auth(config, users);
    }
}
