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

@Module({
  imports: [MongooseModule.forRoot(env.mongoUri), MongooseModule.forFeature(models)],
  controllers: [AuthController, FilesController, SitesController, PublicController, ClubsController, ClubsAdminController],
  providers: [RateLimitService, MailService, AuthService, AuthGuard, FilesService, SiteAccessService, RolesService],
})
export class AppModule {}
