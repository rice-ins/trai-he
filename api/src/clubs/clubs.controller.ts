import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { M, type Club, type MemberProfile, type RoleAssignment } from "../db/schemas";
import { out, outAll } from "../common/util";

/** Danh sách và chi tiết CLB cho trang công khai (WEB04, WEB05). CLB đã ngừng (archived) không hiện. */
@Controller("api/v1/clubs")
export class ClubsController {
  constructor(
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.RoleAssignment) private readonly assignments: Model<RoleAssignment>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
  ) {}

  @Get()
  async list() {
    return outAll(await this.clubs.find({ status: { $ne: "archived" } }).sort({ sort: 1, club_code: 1 }).lean<Club[]>());
  }

  @Get(":slug")
  async one(@Param("slug") slug: string) {
    const club = await this.clubs.findOne({ slug: String(slug), status: { $ne: "archived" } }).lean<Club>();
    if (!club) throw new NotFoundException("Không có câu lạc bộ này");
    // ban chủ nhiệm, cố vấn: chỉ công khai họ tên và vai trò (không email, số điện thoại)
    const rows = await this.assignments.find({ scope: "club", scope_id: club._id, role: { $in: ["club_leader", "club_vice", "advisor"] } }, { user_id: 1, role: 1 }).lean();
    const profiles = await this.profiles.find({ user_id: { $in: rows.map((r) => r.user_id) } }, { user_id: 1, full_name: 1 }).lean();
    const nameOf = new Map(profiles.map((p) => [String(p.user_id), p.full_name]));
    const order = ["club_leader", "club_vice", "advisor"];
    const board = rows.map((r) => ({ role: r.role, name: nameOf.get(String(r.user_id)) ?? "" })).filter((b) => b.name).sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));
    return { ...out(club), board };
  }
}
