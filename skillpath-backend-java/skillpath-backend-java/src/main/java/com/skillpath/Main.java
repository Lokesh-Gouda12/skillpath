package com.skillpath;

import com.skillpath.config.Config;
import com.skillpath.controller.AdminController;
import com.skillpath.controller.AppContext;
import com.skillpath.controller.AssessmentController;
import com.skillpath.controller.AuthController;
import com.skillpath.controller.CareerController;
import com.skillpath.controller.FlagController;
import com.skillpath.controller.HealthController;
import com.skillpath.controller.ProfileController;
import com.skillpath.controller.ProgressController;
import com.skillpath.controller.ResumeController;
import com.skillpath.controller.RoadmapController;
import com.skillpath.db.Database;
import com.skillpath.db.Schema;
import com.skillpath.seed.Seeder;
import com.skillpath.web.Router;
import com.skillpath.web.WebServer;

/**
 * SkillPath backend - start here.
 *
 *   1. read settings        (Config)
 *   2. connect the database (Database) and create the tables (Schema)
 *   3. load starter data    (Seeder)
 *   4. register every URL   (controllers -> Router)
 *   5. start the web server (WebServer)
 */
public final class Main {
    private Main() {}

    public static void main(String[] args) throws Exception {
        System.setProperty("java.awt.headless", "true"); // the PDF reader must not need a screen

        Config config = new Config();
        Database db = new Database(config);
        Schema.create(db);

        AppContext app = new AppContext(config, db);
        Seeder.run(app);

        Router router = new Router();
        new HealthController().register(router);
        new AuthController(app).register(router);
        new ProfileController(app).register(router);
        new ResumeController(app).register(router);
        new AssessmentController(app).register(router);
        new CareerController(app).register(router);
        new RoadmapController(app).register(router);
        new ProgressController(app).register(router);
        new FlagController(app).register(router);
        new AdminController(app).register(router);

        new WebServer(config, router).start();
        System.out.println("SkillPath Java backend is running on http://localhost:" + config.port
                + "  (" + (config.usingPostgres ? "PostgreSQL" : "H2 local database") + ")");
    }
}
