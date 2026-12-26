import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { M } from "../db/schemas";

@Injectable()
export class RateLimitService {
  constructor(@InjectModel(M.RateLimit) private readonly limits: Model<{ _id: string; window_start: Date; count: number }>) {}

  /** true nếu còn được gửi (tối đa max lần trong seconds giây) — 1 câu lệnh nguyên tử, chạy đúng khi có nhiều máy chủ */
  async hit(key: string, max: number, seconds: number) {
    const now = new Date();
    const expired = { $lt: ["$window_start", new Date(now.getTime() - seconds * 1000)] };
    const fresh = { $or: [{ $eq: [{ $type: "$window_start" }, "missing"] }, expired] };
    const doc = await this.limits
      .findOneAndUpdate(
        { _id: key },
        [{ $set: { window_start: { $cond: [fresh, now, "$window_start"] }, count: { $cond: [fresh, 1, { $add: ["$count", 1] }] } } }],
        { upsert: true, new: true, lean: true, updatePipeline: true },
      )
      .exec();
    return (doc?.count ?? 1) <= max;
  }
}
