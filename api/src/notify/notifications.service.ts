import { Injectable, Logger } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { BRAND, env } from "../env";
import { M, type MemberProfile, type Notification, type User } from "../db/schemas";
import { MailService } from "../mail.service";

type Text = { vi: string; en: string };
export type Notice = { type: string; title: Text; body: Text; link?: string; email?: boolean };

/**
 * Thông báo (SRS 3.9): lưu trong hệ thống và gửi email (theo ngôn ngữ người nhận chọn lúc đăng ký).
 * Gửi email lỗi không làm hỏng nghiệp vụ — thông báo trong hệ thống vẫn có.
 */
@Injectable()
export class NotificationsService {
  private readonly log = new Logger("Notify");
  constructor(
    private readonly mail: MailService,
    @InjectModel(M.Notification) private readonly notes: Model<Notification>,
    @InjectModel(M.User) private readonly users: Model<User & { _id: Types.ObjectId }>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
  ) {}

  async send(userIds: Types.ObjectId[], n: Notice) {
    if (!userIds.length) return;
    await this.notes.insertMany(userIds.map((user_id) => ({ user_id, type: n.type, title: n.title, body: n.body, link: n.link ?? "" })));
    if (n.email === false) return;
    const [users, profiles] = await Promise.all([
      this.users.find({ _id: { $in: userIds }, account_status: "active" }, { email: 1 }).lean(),
      this.profiles.find({ user_id: { $in: userIds } }, { user_id: 1, locale: 1 }).lean(),
    ]);
    const localeOf = new Map(profiles.map((p) => [String(p.user_id), p.locale === "en" ? "en" : "vi"] as const));
    for (const u of users) {
      const l = localeOf.get(String(u._id)) ?? "vi";
      // link khu quản trị không kèm ngôn ngữ; link khu thành viên / trang công khai thì có
      const link = !n.link ? undefined : n.link.startsWith("/admin") ? `${env.appUrl}${n.link}` : `${env.appUrl}/${l}${n.link}`;
      void this.mail
        .send(u.email, `${n.title[l]} — ${BRAND}`, n.body[l], link, { button: l === "en" ? "Open" : "Mở trang", logBody: true })
        .catch((e) => this.log.error(`[mail ${n.type}] ${e}`));
    }
  }
}
