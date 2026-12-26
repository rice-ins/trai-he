import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { env } from "./env";
import { models } from "./db/schemas";
import { RateLimitService } from "./common/rate-limit.service";
import { MailService } from "./mail.service";
import { AuthService } from "./auth/auth.service";
import { AuthGuard } from "./auth/auth.guard";
import { AuthController } from "./auth/auth.controller";
import { FilesService } from "./files/files.service";
import { FilesController } from "./files/files.controller";
import { SiteAccessService } from "./sites/site-access.service";
import { SitesController } from "./sites/sites.controller";
import { PublicController } from "./public/public.controller";
import { ClubsController } from "./clubs/clubs.controller";
import { ClubsAdminController } from "./clubs/clubs-admin.controller";
import { RolesService } from "./access/roles.service";
import { RolesController } from "./access/roles.controller";
import { AuditService } from "./audit/audit.service";
import { NotificationsService } from "./notify/notifications.service";
import { MembershipService } from "./members/membership.service";
import { MembersController } from "./members/members.controller";
import { RegisterController } from "./auth/register.controller";
import { MeController } from "./me/me.controller";
import { AdminController, HealthController } from "./admin/admin.controller";
import { ProjectsService } from "./projects/projects.service";
import { ProjectsController, PublicProjectsController } from "./projects/projects.controller";
import { CronController, TasksController } from "./projects/tasks.controller";
import { PeopleService } from "./common/people.service";
import { EventsService } from "./events/events.service";
import { EventsController, MyEventsController, PublicEventsController } from "./events/events.controller";
import { LibraryAdminController, LibraryService, MyLibraryController, PublicLibraryController } from "./library/library.controller";
import { PortfolioService } from "./portfolio/portfolio.service";
import { MyPortfolioController, PortfolioReviewController, PublicPortfolioController } from "./portfolio/portfolio.controller";
import { PublicAdvisorsController, RivaController } from "./riva/riva.controller";
import { ReportsController } from "./reports/reports.controller";

@Module({
  imports: [MongooseModule.forRoot(env.mongoUri), MongooseModule.forFeature(models)],
  controllers: [AuthController, FilesController, SitesController, PublicController, ClubsController, ClubsAdminController, RegisterController, MeController, MembersController, RolesController, AdminController, HealthController, ProjectsController, PublicProjectsController, TasksController, CronController, EventsController, MyEventsController, PublicEventsController, LibraryAdminController, MyLibraryController, PublicLibraryController, MyPortfolioController, PortfolioReviewController, PublicPortfolioController, RivaController, PublicAdvisorsController, ReportsController],
  providers: [RateLimitService, MailService, AuthService, AuthGuard, FilesService, SiteAccessService, RolesService, AuditService, NotificationsService, MembershipService, ProjectsService, PeopleService, EventsService, LibraryService, PortfolioService],
})
export class AppModule {}
