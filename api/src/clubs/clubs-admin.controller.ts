import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { CLUB_FIELDS } from "@clb/shared/blueprints/club";
import { fieldsToZod } from "@clb/shared/blueprints/to-zod";
import { M, type Club, type Site } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { isDuplicate, oid, out, outAll, parse } from "../common/util";
import { revalidateSite } from "../sites/notify";

const MANAGERS = ["super_admin", "board"] as const;

/**
 * Quản trị thông tin CLB (SRS 1.3, 3.3): Super Admin và Ban điều hành tạo, sửa, tạm dừng, mở thêm CLB
 * mà không cần sửa code. Không xoá hẳn CLB — chuyển trạng thái "archived" để giữ dữ liệu đã phát sinh (SRS 6.3).
 */
@Controller("api/clubs")
@UseGuards(AuthGuard)
export class ClubsAdminController {
  constructor(
    private readonly roles: RolesService,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.Site) private readonly sites: Model<Site>,
  ) {}

  /** Chỉ giữ các trường đã khai báo ở CLUB_FIELDS */
  private clean(body: unknown) {
    const data = parse(fieldsToZod(CLUB_FIELDS), body, true) as Record<string, unknown>;
    return Object.fromEntries(Object.keys(CLUB_FIELDS).map((k) => [k, data[k]]));
  }

  /** Báo trang web làm mới danh sách CLB */
  private async refresh() {
    const site = await this.sites.findOne({ blueprint: "clb" }).lean<Site>();
    return site ? revalidateSite(site) : { ok: false, reason: "Chưa có site" };
  }

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, MANAGERS);
    return outAll(await this.clubs.find({}).sort({ sort: 1, club_code: 1 }).lean<Club[]>());
  }

  @Get(":id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, MANAGERS);
    const club = await this.clubs.findById(oid(id)).lean<Club>();
    if (!club) throw new NotFoundException("Không có câu lạc bộ này");
    return out(club);
  }

  @Post()
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, MANAGERS);
    try {
      const club = await this.clubs.create(this.clean(body));
      const sync = await this.refresh();
      return { ok: true, id: String(club._id), synced: sync.ok };
    } catch (e) {
      if (isDuplicate(e)) throw new BadRequestException("Mã CLB hoặc mã trong đường dẫn đã có, chọn mã khác");
      throw e;
    }
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, MANAGERS);
    try {
      const r = await this.clubs.updateOne({ _id: oid(id) }, { $set: this.clean(body) });
      if (r.matchedCount === 0) throw new NotFoundException("Không có câu lạc bộ này");
    } catch (e) {
      if (isDuplicate(e)) throw new BadRequestException("Mã CLB hoặc mã trong đường dẫn đã có, chọn mã khác");
      throw e;
    }
    const sync = await this.refresh();
    return { ok: true, id, synced: sync.ok };
  }
}
