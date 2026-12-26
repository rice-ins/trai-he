import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { M, type Club, type ClubMembership, type MemberProfile, type RoleAssignment, type User } from "../db/schemas";

type Id = Types.ObjectId | null | undefined;
const uniq = (ids: Id[]) => [...new Map(ids.filter(Boolean).map((i) => [String(i), i!])).values()];

/** Tra tên người và CLB theo id — dùng chung cho dự án, sự kiện, thư viện, hồ sơ năng lực, báo cáo */
@Injectable()
export class PeopleService {
  constructor(
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.User) private readonly users: Model<User & { _id: Types.ObjectId }>,
    @InjectModel(M.Club) private readonly clubModel: Model<Club>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.RoleAssignment) private readonly assignments: Model<RoleAssignment>,
  ) {}

  /** Tên hiển thị: họ tên trong hồ sơ, chưa có hồ sơ thì dùng email (chỉ cho khu quản trị — trang công khai phải tự lọc) */
  async names(ids: Id[]) {
    const list = uniq(ids);
    const [ps, us] = await Promise.all([
      this.profiles.find({ user_id: { $in: list } }, { user_id: 1, full_name: 1, member_code: 1 }).lean(),
      this.users.find({ _id: { $in: list } }, { email: 1 }).lean(),
    ]);
    const map = new Map<string, { id: string; name: string; code: string }>();
    for (const u of us) map.set(String(u._id), { id: String(u._id), name: u.email, code: "" });
    for (const p of ps) map.set(String(p.user_id), { id: String(p.user_id), name: p.full_name, code: p.member_code ?? "" });
    return (id: Id) => (id ? (map.get(String(id)) ?? { id: String(id), name: "", code: "" }) : null);
  }

  async clubs(ids: Types.ObjectId[]) {
    const rows = await this.clubModel.find({ _id: { $in: ids } }, { name: 1, club_code: 1, slug: 1 }).lean<Club[]>();
    const map = new Map(rows.map((c) => [String(c._id), { id: String(c._id), name: c.name?.vi ?? "", name_en: c.name?.en ?? "", club_code: c.club_code, slug: c.slug }]));
    return (id: Types.ObjectId) => map.get(String(id)) ?? { id: String(id), name: "", name_en: "", club_code: "", slug: "" };
  }

  /** Người của các CLB: thành viên đang hoạt động, ban chủ nhiệm, cố vấn */
  async ofClubs(clubIds: Types.ObjectId[]) {
    const [active, staff] = await Promise.all([
      this.memberships.distinct("user_id", { club_id: { $in: clubIds }, status: "active" }),
      this.assignments.find({ scope: "club", scope_id: { $in: clubIds }, role: { $in: ["club_leader", "club_vice", "advisor"] } }, { user_id: 1, role: 1 }).lean(),
    ]);
    const nameOf = await this.names([...active, ...staff.map((s) => s.user_id)]);
    const advisors = new Set(staff.filter((s) => s.role === "advisor").map((s) => String(s.user_id)));
    const ids = [...new Set([...active.map(String), ...staff.map((s) => String(s.user_id))])];
    return ids.map((id) => ({ ...nameOf(new Types.ObjectId(id))!, advisor: advisors.has(id) })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }
}
