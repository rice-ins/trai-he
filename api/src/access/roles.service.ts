import { ForbiddenException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import type { GlobalRole } from "@clb/shared/domain/roles";
import { M } from "../db/schemas";

/**
 * Kiểm tra vai trò ở phía API (NFR05): giao diện chỉ ẩn nút, quyền thật quyết định ở đây.
 * Kiểm tra theo CLB / dự án thêm dần theo từng đợt.
 */
@Injectable()
export class RolesService {
  constructor(@InjectModel(M.RoleAssignment) private readonly assignments: Model<{ user_id: Types.ObjectId; role: string; scope: string }>) {}

  /** Có ít nhất 1 trong các vai trò toàn hệ thống không */
  async hasGlobal(userId: string, roles: readonly GlobalRole[]) {
    return !!(await this.assignments.exists({ user_id: new Types.ObjectId(userId), scope: "global", role: { $in: roles } }));
  }

  /** Không có vai trò → 403 */
  async requireGlobal(userId: string, roles: readonly GlobalRole[]) {
    if (!(await this.hasGlobal(userId, roles))) throw new ForbiddenException("Bạn không có quyền làm việc này");
  }
}
