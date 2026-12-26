import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { M, type Club } from "../db/schemas";
import { out, outAll } from "../common/util";

/** Danh sách và chi tiết CLB cho trang công khai (WEB04, WEB05). CLB đã ngừng (archived) không hiện. */
@Controller("api/v1/clubs")
export class ClubsController {
  constructor(@InjectModel(M.Club) private readonly clubs: Model<Club>) {}

  @Get()
  async list() {
    return outAll(await this.clubs.find({ status: { $ne: "archived" } }).sort({ sort: 1, club_code: 1 }).lean<Club[]>());
  }

  @Get(":slug")
  async one(@Param("slug") slug: string) {
    const club = await this.clubs.findOne({ slug: String(slug), status: { $ne: "archived" } }).lean<Club>();
    if (!club) throw new NotFoundException("Không có câu lạc bộ này");
    return out(club);
  }
}
