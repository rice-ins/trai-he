import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { cmsRoleOf } from "@clb/shared/domain/roles";
import { M, type Site } from "../db/schemas";

export type Role = "owner" | "editor";
type Member = { site_id: Types.ObjectId; user_id: Types.ObjectId; role: Role };
type Assignment = { user_id: Types.ObjectId; role: string };

const rank = (r: Role | undefined) => (r === "owner" ? 2 : r === "editor" ? 1 : 0);
const best = (a: Role | undefined, b: Role | undefined) => (rank(a) >= rank(b) ? a : b);

/**
 * Quyền quản trị nội dung website (CMS). Ai được sửa:
 * - thành viên ghi trong site_members (owner / editor), và
 * - vai trò toàn hệ thống: Super Admin = owner, Ban điều hành = editor (gỡ vai trò → mất quyền sửa web theo).
 * Có cả 2 nguồn thì lấy quyền cao hơn.
 */
@Injectable()
export class SiteAccessService {
  constructor(
    @InjectModel(M.Site) private readonly sites: Model<Site>,
    @InjectModel(M.SiteMember) private readonly members: Model<Member>,
    @InjectModel(M.RoleAssignment) private readonly assignments: Model<Assignment>,
  ) {}

  /** Quyền web từ vai trò toàn hệ thống của 1 người */
  private async globalRole(uid: Types.ObjectId) {
    const rows = await this.assignments.find({ user_id: uid, scope: "global", role: { $in: ["super_admin", "board"] } }, { role: 1 }).lean();
    return cmsRoleOf(rows.map((r) => r.role));
  }

  /** Các site mình sửa được, kèm vai trò (menu quản trị chỉ hiện "Cài đặt site" cho owner) */
  async mySites(userId: string) {
    const uid = new Types.ObjectId(userId);
    const [members, global] = await Promise.all([this.members.find({ user_id: uid }, { site_id: 1, role: 1 }).lean(), this.globalRole(uid)]);
    const roleOf = new Map(members.map((m) => [String(m.site_id), m.role]));
    const sites = await this.sites.find(global ? {} : { _id: { $in: members.map((m) => m.site_id) } }).sort({ name: 1 }).lean<Site[]>();
    return sites.map((s) => ({ ...s, role: best(roleOf.get(String(s._id)), global) }));
  }

  /** Vai trò của 1 người ở 1 site (undefined = không có quyền) */
  async roleIn(siteId: Types.ObjectId, userId: string): Promise<Role | undefined> {
    const uid = new Types.ObjectId(userId);
    const [member, global] = await Promise.all([this.members.findOne({ site_id: siteId, user_id: uid }, { role: 1 }).lean(), this.globalRole(uid)]);
    return best(member?.role, global);
  }

  /** Người có quyền sửa web nhờ vai trò toàn hệ thống — để trang Thành viên liệt kê (không gỡ ở đó được) */
  async globalEditors() {
    const rows = await this.assignments.find({ scope: "global", role: { $in: ["super_admin", "board"] } }, { user_id: 1, role: 1 }).lean();
    const byUser = new Map<string, string[]>();
    for (const r of rows) byUser.set(String(r.user_id), [...(byUser.get(String(r.user_id)) ?? []), r.role]);
    return [...byUser].map(([user_id, roles]) => ({ user_id, role: cmsRoleOf(roles)! }));
  }

  /** Site theo slug + vai trò; không có quyền → 404 (ẩn hẳn site); cần owner mà không phải → 403 */
  async require(slug: string, userId: string, owner = false) {
    const site = await this.sites.findOne({ slug }).lean<Site>();
    const role = site ? await this.roleIn(site._id, userId) : undefined;
    if (!site || !role) throw new NotFoundException("Không có site này");
    if (owner && role !== "owner") throw new ForbiddenException("Chỉ owner được làm việc này");
    return { site, role };
  }
}
