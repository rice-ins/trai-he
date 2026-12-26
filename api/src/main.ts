import { z } from "zod";
import "reflect-metadata";
import { env } from "./env";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";

/**
 * API của website CLB Light Up Your Talent Future (NestJS + MongoDB): dữ liệu, đăng nhập, file, phân quyền.
 * Web Next.js (thư mục ../web) gọi sang đây; mọi kiểm tra quyền nằm ở API này (NFR05).
 */
// lỗi mặc định của zod bằng tiếng Việt (trường nào có thông báo riêng thì vẫn dùng thông báo đó)
z.config(z.locales.vi());

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.set("trust proxy", env.trustProxy);
  app.disable("x-powered-by");
  // landing page có thể gửi form dạng text/plain (tránh hỏi CORS) — vẫn đọc như JSON
  app.useBodyParser("json", { type: ["application/json", "text/plain"], limit: "1mb" });
  app.useBodyParser("urlencoded", { extended: true, limit: "1mb" });
  app.enableShutdownHooks();
  await app.listen(env.port);
  new Logger("CLB API").log(`Đang chạy tại http://localhost:${env.port}`);
}
bootstrap();
