import crypto from "node:crypto";
import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Model, Types } from "mongoose";
import { BRAND, env } from "../env";
import { M, type User } from "../db/schemas";
import { MailService } from "../mail.service";

export type Amr = "pwd" | "otp";
export type AuthUser = { id: string; email: string; amr: Amr };
type UserDoc = User & { _id: Types.ObjectId };
type LoginCode = { _id: Types.ObjectId; email: string; site_id: Types.ObjectId; code_hash: string; attempts: number; expires_at: Date };

const SESSION_DAYS = 7;
const CODE_MINUTES = 10;
const CODE_ATTEMPTS = 5;
/** băm giả để so sánh khi email không tồn tại (thời gian trả lời như nhau) */
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
/** mã băm kèm email + site + JWT_SECRET: lộ bảng login_codes cũng không dò ngược được mã 6 số */
const codeHash = (code: string, email: string, siteId: Types.ObjectId) => sha256(`${code}|${email}|${String(siteId)}|${env.jwtSecret}`);

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(M.User) private readonly users: Model<User>,
    @InjectModel(M.PasswordToken) private readonly tokens: Model<{ token_hash: string; user_id: Types.ObjectId; purpose: string; expires_at: Date }>,
    @InjectModel(M.LoginCode) private readonly codes: Model<LoginCode>,
    @InjectModel(M.SiteMember) private readonly siteMembers: Model<{ user_id: Types.ObjectId }>,
    @InjectModel(M.RoleAssignment) private readonly roles: Model<{ user_id: Types.ObjectId }>,
    private readonly mail: MailService,
  ) {}

  /** Xoá hẳn tài khoản đăng nhập nếu không còn gắn với nơi nào (quyền sửa web, vai trò). Trả về đã xoá hay chưa. */
  async removeIfUnused(userId: Types.ObjectId) {
    const used = await Promise.all([this.siteMembers.exists({ user_id: userId }), this.roles.exists({ user_id: userId })]);
    if (used.some(Boolean)) return false;
    await Promise.all([this.tokens.deleteMany({ user_id: userId }), this.users.deleteOne({ _id: userId })]);
    return true;
  }

  /** Phiên đăng nhập = JWT ký bằng JWT_SECRET, hạn 7 ngày */
  private sign(user: Pick<UserDoc, "_id">, amr: Amr = "pwd") {
    return jwt.sign({ sub: String(user._id), amr }, env.jwtSecret, { expiresIn: `${SESSION_DAYS}d` });
  }

  private session(user: Pick<UserDoc, "_id">, amr: Amr = "pwd") {
    return { token: this.sign(user, amr), max_age: SESSION_DAYS * 86400 };
  }

  /**
   * Gửi mã đăng nhập 6 số tới email (thí sinh). Xin mã mới thì mã cũ mất hiệu lực.
   * Trả về có gửi được email không (chưa cấu hình gửi email → mã in ra log của API).
   */
  async sendLoginCode(email: string, site: { _id: Types.ObjectId; name: string }) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await this.codes.updateOne(
      { site_id: site._id, email },
      { $set: { code_hash: codeHash(code, email, site._id), attempts: 0, expires_at: new Date(Date.now() + CODE_MINUTES * 60_000) } },
      { upsert: true },
    );
    return this.mail
      .send(
        email,
        `${code} là mã xác thực ${BRAND} của bạn`,
        `Mã xác thực ${site.name} của bạn là: ${code}\nMã có hạn ${CODE_MINUTES} phút và chỉ dùng được 1 lần.\nNếu bạn không yêu cầu, hãy bỏ qua email này.`,
      )
      .catch(() => false);
  }

  /** Kiểm tra mã: đúng → phiên "otp" (tạo tài khoản nếu email chưa có); sai quá 5 lần hoặc hết hạn → phải xin mã mới */
  async verifyLoginCode(email: string, code: string, siteId: Types.ObjectId) {
    const fail = () => new UnauthorizedException("Mã không đúng hoặc đã hết hạn");
    if (!/^\d{6}$/.test(code)) throw fail();
    const row = await this.codes.findOneAndUpdate(
      { site_id: siteId, email, expires_at: { $gt: new Date() }, attempts: { $lt: CODE_ATTEMPTS } },
      { $inc: { attempts: 1 } },
      { new: true },
    ).lean<LoginCode>();
    if (!row) throw fail();
    const a = Buffer.from(row.code_hash);
    const b = Buffer.from(codeHash(code, email, siteId));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw fail();
    await this.codes.deleteOne({ _id: row._id }); // dùng 1 lần
    const user = await this.studentAccount(email);
    return { ...this.session(user, "otp"), user_id: String(user._id) };
  }

  /** Tài khoản thí sinh theo email (chưa có thì tạo, không mật khẩu — đăng nhập bằng mã email). Dùng khi nhập mã và khi tư vấn viên mời */
  async studentAccount(email: string) {
    return (await this.users.findOneAndUpdate({ email }, { $setOnInsert: { email } }, { upsert: true, new: true }).lean<UserDoc>())!;
  }

  /** Cấp phiên mới cùng loại khi phiên hiện tại còn hạn (thí sinh mở trang thường xuyên thì không phải đăng nhập lại) */
  refresh(user: AuthUser) {
    return this.session({ _id: user.id as unknown as Types.ObjectId }, user.amr);
  }

  async login(email: string, password: string) {
    const user = await this.users.findOne({ email: String(email ?? "").trim().toLowerCase() }).lean<UserDoc>();
    // so sánh cả khi không có tài khoản để thời gian trả lời như nhau
    const ok = await bcrypt.compare(String(password ?? ""), user?.password_hash || DUMMY_HASH);
    if (!user || !user.password_hash || !ok) throw new UnauthorizedException("Sai email hoặc mật khẩu");
    if (user.account_status === "locked") throw new UnauthorizedException("Tài khoản đang bị khoá");
    return this.session(user);
  }

  /** Kiểm tra phiên: chữ ký, hạn, tài khoản còn tồn tại, chưa đổi mật khẩu sau khi đăng nhập */
  async verify(token: string): Promise<AuthUser> {
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    } catch {
      throw new UnauthorizedException("Phiên đăng nhập hết hạn");
    }
    const user = payload.sub ? await this.users.findById(payload.sub).lean<UserDoc>() : null;
    if (!user || user.account_status === "locked") throw new UnauthorizedException("Phiên đăng nhập hết hạn");
    if (user.password_changed_at && (payload.iat ?? 0) * 1000 < user.password_changed_at.getTime() - 1000) {
      throw new UnauthorizedException("Mật khẩu đã đổi, vui lòng đăng nhập lại");
    }
    // phiên cũ (trước khi có amr) đều là đăng nhập bằng mật khẩu
    return { id: String(user._id), email: user.email, amr: payload.amr === "otp" ? "otp" : "pwd" };
  }

  /** Tạo link đặt mật khẩu dùng 1 lần (mời: 7 ngày, quên mật khẩu: 1 giờ) */
  private async passwordLink(userId: Types.ObjectId, purpose: "invite" | "reset") {
    const raw = crypto.randomBytes(32).toString("base64url");
    const hours = purpose === "invite" ? 24 * 7 : 1;
    await this.tokens.create({ token_hash: sha256(raw), user_id: userId, purpose, expires_at: new Date(Date.now() + hours * 3600_000) });
    return `${env.appUrl}/dat-mat-khau?token=${raw}`;
  }

  /**
   * Cấp tài khoản cho email (dùng khi mời thành viên / tư vấn viên):
   * chưa có tài khoản hoặc chưa từng đặt mật khẩu → tạo + gửi email mời; có rồi → chỉ trả id.
   */
  async ensureAccount(email: string, invitedTo: string) {
    let user = await this.users.findOne({ email }).lean<UserDoc>();
    if (!user) user = (await this.users.create({ email })).toObject() as UserDoc;
    if (user.password_hash) return { userId: user._id, invited: false, mailed: false };
    const link = await this.passwordLink(user._id, "invite");
    // lỗi gửi email không làm hỏng việc cấp quyền: báo lại cho người mời (mời lại sau / dùng "Quên mật khẩu?")
    const mailed = await this.mail
      .send(
        email,
        `Bạn được mời vào ${invitedTo}`,
        `Xin chào,\nBạn được mời vào ${invitedTo} của ${BRAND}. Bấm nút bên dưới để đặt mật khẩu (link có hạn 7 ngày).`,
        link,
      )
      .catch(() => false);
    return { userId: user._id, invited: true, mailed };
  }

  /** Quên mật khẩu: luôn trả lời giống nhau để không lộ email nào có tài khoản */
  async forgot(email: string) {
    const user = await this.users.findOne({ email: String(email ?? "").trim().toLowerCase() }).lean<UserDoc>();
    if (!user) return;
    const link = await this.passwordLink(user._id, "reset");
    await this.mail.send(user.email, `Đặt lại mật khẩu ${BRAND}`, "Bấm nút bên dưới để đặt mật khẩu mới (link có hạn 1 giờ). Nếu bạn không yêu cầu, hãy bỏ qua email này.", link);
  }

  /** Đặt mật khẩu từ link email → đăng nhập luôn */
  async setPassword(rawToken: string, password: string) {
    if (typeof password !== "string" || password.length < 8) throw new BadRequestException("Mật khẩu tối thiểu 8 ký tự");
    const t = await this.tokens.findOneAndDelete({ token_hash: sha256(String(rawToken ?? "")), expires_at: { $gt: new Date() } }).lean();
    if (!t) throw new BadRequestException("Link đã hết hạn hoặc không hợp lệ. Vào trang đăng nhập, bấm “Quên mật khẩu?” để nhận link mới.");
    const user = await this.users
      .findByIdAndUpdate(t.user_id, { password_hash: await bcrypt.hash(password, 10), password_changed_at: new Date() }, { new: true })
      .lean<UserDoc>();
    if (!user) throw new BadRequestException("Tài khoản không còn tồn tại");
    await this.tokens.deleteMany({ user_id: user._id }); // các link cũ hết hiệu lực
    return this.session(user);
  }
}
