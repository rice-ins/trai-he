import { Injectable, Logger } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { M, type AuditLog } from "../db/schemas";

type Entry = { actor?: { id: string; email: string } | null; action: string; targetType?: string; targetId?: Types.ObjectId | string | null; detail?: string; ip?: string };

/** Ghi nhật ký hệ thống (NFR08). Lỗi ghi nhật ký không làm hỏng thao tác chính */
@Injectable()
export class AuditService {
  private readonly log = new Logger("Audit");
  constructor(@InjectModel(M.AuditLog) private readonly logs: Model<AuditLog>) {}

  async write(e: Entry) {
    try {
      await this.logs.create({
        actor_id: e.actor ? new Types.ObjectId(e.actor.id) : null,
        actor_email: e.actor?.email ?? "",
        action: e.action,
        target_type: e.targetType ?? "",
        target_id: e.targetId ? new Types.ObjectId(String(e.targetId)) : null,
        detail: (e.detail ?? "").slice(0, 500),
        ip: e.ip ?? "",
      });
    } catch (err) {
      this.log.error(`Không ghi được nhật ký ${e.action}: ${err}`);
    }
  }
}
