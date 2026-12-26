import { ForbiddenException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import type { GlobalRole } from "@clb/shared/domain/roles";
import { M } from "../db/schemas";

type Assignment = { user_id: Types.ObjectId; role: string; scope: string; scope_id: Types.ObjectId | null };

/** Vai trò được quản lý mọi CLB */
export const ALL_CLUBS: readonly GlobalRole[] = ["super_admin", "board"];
/** Vai trò quản lý thành viên trong CLB của mình */
const CLUB_MANAGERS = ["club_leader", "club_vice"];

/**
 * Kiểm tra vai trò ở phía API (NFR05): giao diện chỉ ẩn nút, quyền thật quyết định ở đây.
 * Quyền của chủ nhiệm / phó chủ nhiệm chỉ có hiệu lực trong CLB được giao (SRS 2.2, TC05).
 */
@Injectable()
export class RolesService {
  constructor(@InjectModel(M.RoleAssignment) private readonly assignments: Model<Assignment>) {}

  /** Có ít nhất 1 trong các vai trò toàn hệ thống không */
  async hasGlobal(userId: string, roles: readonly GlobalRole[]) {
    return !!(await this.assignments.exists({ user_id: new Types.ObjectId(userId), scope: "global", role: { $in: roles } }));
  }

  /** Không có vai trò → 403 */
  async requireGlobal(userId: string, roles: readonly GlobalRole[]) {
    if (!(await this.hasGlobal(userId, roles))) throw new ForbiddenException("Bạn không có quyền làm việc này");
  }

  /** Các CLB người này được quản lý thành viên: "all" (Super Admin, Ban điều hành) hoặc danh sách id CLB được giao (có thể rỗng) */
  async managedClubs(userId: string): Promise<"all" | Types.ObjectId[]> {
    const rows = await this.assignments.find({ user_id: new Types.ObjectId(userId) }, { role: 1, scope: 1, scope_id: 1 }).lean();
    if (rows.some((r) => r.scope === "global" && (ALL_CLUBS as readonly string[]).includes(r.role))) return "all";
    return rows.filter((r) => r.scope === "club" && CLUB_MANAGERS.includes(r.role) && r.scope_id).map((r) => r.scope_id!);
  }

  async canManageClub(userId: string, clubId: Types.ObjectId) {
    const m = await this.managedClubs(userId);
    return m === "all" || m.some((id) => id.equals(clubId));
  }

  /** Người duyệt thành viên của 1 CLB: chủ nhiệm, phó chủ nhiệm của CLB đó; không có ai thì Ban điều hành + Super Admin */
  async approversOf(clubId: Types.ObjectId): Promise<Types.ObjectId[]> {
    const local = await this.assignments.find({ scope: "club", scope_id: clubId, role: { $in: CLUB_MANAGERS } }, { user_id: 1 }).lean();
    const rows = local.length ? local : await this.assignments.find({ scope: "global", role: { $in: ALL_CLUBS } }, { user_id: 1 }).lean();
    return [...new Map(rows.map((r) => [String(r.user_id), r.user_id])).values()];
  }

  /** Mọi vai trò của 1 người (đọc 1 lần rồi tự xét, tránh hỏi DB nhiều lượt) */
  async of(userId: string) {
    const rows = await this.assignments.find({ user_id: new Types.ObjectId(userId) }, { role: 1, scope: 1, scope_id: 1 }).lean();
    const global = (r: GlobalRole) => rows.some((x) => x.scope === "global" && x.role === r);
    const inClub = (roles: readonly string[]) => rows.filter((x) => x.scope === "club" && roles.includes(x.role) && x.scope_id).map((x) => x.scope_id!);
    return {
      board: global("super_admin") || global("board"),
      riva: global("riva_rep"),
      /** CLB mình là chủ nhiệm / phó chủ nhiệm */
      managed: inClub(CLUB_MANAGERS),
      /** CLB mình làm cố vấn */
      advised: inClub(["advisor"]),
      /** CLB mình là thành viên đang hoạt động */
      memberOf: inClub(["member"]),
    };
  }

  /** Người giữ 1 vai trò toàn hệ thống */
  async usersWithGlobal(roles: readonly GlobalRole[]): Promise<Types.ObjectId[]> {
    const rows = await this.assignments.find({ scope: "global", role: { $in: roles } }, { user_id: 1 }).lean();
    return [...new Map(rows.map((r) => [String(r.user_id), r.user_id])).values()];
  }

  /** Chủ nhiệm, phó chủ nhiệm của 1 CLB */
  async managersOf(clubId: Types.ObjectId): Promise<Types.ObjectId[]> {
    const rows = await this.assignments.find({ scope: "club", scope_id: clubId, role: { $in: CLUB_MANAGERS } }, { user_id: 1 }).lean();
    return rows.map((r) => r.user_id);
  }

  /** Gán / gỡ vai trò theo phạm vi (vd trưởng dự án của 1 dự án) */
  async setScoped(userId: Types.ObjectId, role: string, scope: "club" | "project", scopeId: Types.ObjectId, on: boolean) {
    const key = { user_id: userId, role, scope_id: scopeId };
    if (on) await this.assignments.updateOne(key, { $setOnInsert: { scope, granted_by: null, created_at: new Date() } }, { upsert: true });
    else await this.assignments.deleteOne(key);
  }

  /** Gán / gỡ vai trò "member" của 1 CLB theo trạng thái tham gia */
  async syncMember(userId: Types.ObjectId, clubId: Types.ObjectId, active: boolean) {
    const key = { user_id: userId, role: "member", scope_id: clubId };
    if (active) await this.assignments.updateOne(key, { $setOnInsert: { scope: "club", granted_by: null, created_at: new Date() } }, { upsert: true });
    else await this.assignments.deleteOne(key);
  }
}
