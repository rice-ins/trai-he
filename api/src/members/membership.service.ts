import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { membershipMove, type MembershipAction, type MembershipStatus } from "@clb/shared/domain/member";
import { M, type ApprovalRecord, type Club, type ClubMembership, type MemberProfile } from "../db/schemas";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { NotificationsService, type Notice } from "../notify/notifications.service";
import type { AuthUser } from "../auth/auth.service";

const REASON = { role: "Bạn không có quyền làm việc này", state: "Yêu cầu đã được xử lý hoặc không còn ở trạng thái này", comment: "Cần ghi lý do / nội dung cần bổ sung" } as const;

/**
 * Nơi DUY NHẤT đổi trạng thái tham gia CLB. Mỗi lần đổi: kiểm tra luật (shared/domain/member.ts) → ghi trạng thái mới
 * (có điều kiện trạng thái cũ, 2 người bấm cùng lúc chỉ 1 người thành công) → lịch sử duyệt → vai trò thành viên → thông báo → nhật ký.
 */
@Injectable()
export class MembershipService {
  constructor(
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
  ) {}

  /** Gửi yêu cầu tham gia 1 CLB (lúc xác thực email xong, hoặc thành viên xin thêm CLB). Đã có dòng cũ bị từ chối / đã rời → đăng ký lại */
  async request(userId: Types.ObjectId, clubId: Types.ObjectId, actor: AuthUser | null) {
    const club = await this.clubs.findOne({ _id: clubId, status: "active" }).lean<Club>();
    if (!club) throw new BadRequestException("Câu lạc bộ không tồn tại hoặc đang tạm dừng");
    if (!club.recruiting) throw new BadRequestException("Câu lạc bộ chưa mở đợt tuyển thành viên");
    const existing = await this.memberships.findOne({ user_id: userId, club_id: clubId }).lean<ClubMembership>();
    if (existing) {
      if (!actor) return existing; // tạo lại lúc xác thực email: đã có thì thôi
      return this.transition(String(existing._id), "reapply", actor, "");
    }
    const row = (await this.memberships.create({ user_id: userId, club_id: clubId, status: "pending" })).toObject() as ClubMembership;
    await this.records.create({ subject_type: "membership", subject_id: row._id, user_id: userId, club_id: clubId, actor_id: userId, action: "request", previous_status: "", new_status: "pending", comment: "" });
    await this.tellApprovers(club, userId);
    return row;
  }

  /** Người phụ trách đưa thẳng 1 thành viên vào CLB (tham gia thêm / chuyển CLB) — không qua bước chờ duyệt */
  async addByStaff(userId: Types.ObjectId, clubId: Types.ObjectId, actor: AuthUser) {
    if (!(await this.roles.canManageClub(actor.id, clubId))) throw new ForbiddenException(REASON.role);
    const club = await this.clubs.findOne({ _id: clubId, status: { $ne: "archived" } }).lean<Club>();
    if (!club) throw new BadRequestException("Câu lạc bộ không tồn tại");
    const before = await this.memberships.findOne({ user_id: userId, club_id: clubId }).lean<ClubMembership>();
    if (before?.status === "active") throw new BadRequestException("Thành viên đã ở trong câu lạc bộ này");
    const now = new Date();
    const row = await this.memberships
      .findOneAndUpdate({ user_id: userId, club_id: clubId }, { $set: { status: "active", decided_at: now, decided_by: new Types.ObjectId(actor.id), last_comment: "" }, $setOnInsert: { requested_at: now } }, { upsert: true, new: true })
      .lean<ClubMembership>();
    await this.records.create({ subject_type: "membership", subject_id: row!._id, user_id: userId, club_id: clubId, actor_id: new Types.ObjectId(actor.id), action: "add", previous_status: before?.status ?? "", new_status: "active", comment: "" });
    await this.roles.syncMember(userId, clubId, true);
    const vi = club.name?.vi ?? "";
    await this.notify.send([userId], {
      type: "membership.add",
      title: { vi: "Bạn được thêm vào câu lạc bộ", en: "You have been added to a club" },
      body: { vi: `Bạn đã là thành viên của ${vi}.`, en: `You are now a member of ${club.name?.en || vi}.` },
      link: "/tai-khoan/cau-lac-bo",
    });
    await this.audit.write({ actor, action: "membership.add", targetType: "membership", targetId: row!._id, detail: vi });
    return row!;
  }

  private async tellApprovers(club: Club, userId: Types.ObjectId) {
    const profile = await this.profiles.findOne({ user_id: userId }, { full_name: 1 }).lean();
    const name = profile?.full_name ?? "";
    await this.notify.send(await this.roles.approversOf(club._id), {
      type: "membership.request",
      title: { vi: "Có yêu cầu tham gia câu lạc bộ", en: "New request to join a club" },
      body: { vi: `${name} xin tham gia ${club.name?.vi}.`, en: `${name} asked to join ${club.name?.en || club.name?.vi}.` },
      link: "/admin/thanh-vien?trang-thai=pending",
    });
  }

  async transition(id: string, action: MembershipAction, actor: AuthUser, comment: string, note = "") {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException("Không tìm thấy");
    const row = await this.memberships.findById(id).lean<ClubMembership>();
    if (!row) throw new NotFoundException("Không tìm thấy");
    const owner = String(row.user_id) === actor.id;
    const staff = await this.roles.canManageClub(actor.id, row.club_id);
    // không phải chủ hồ sơ, cũng không quản lý CLB này → coi như không tồn tại (TC04, TC05)
    if (!owner && !staff) throw new NotFoundException("Không tìm thấy");

    const from = row.status as MembershipStatus;
    comment = String(comment ?? "").trim().slice(0, 1000);
    // người vừa là chủ hồ sơ vừa quản lý CLB: thử quyền chủ hồ sơ trước, không tự duyệt cho chính mình
    const move = membershipMove(from, action, owner ? "owner" : "staff", comment);
    if (!move.ok) {
      if (move.reason === "role") throw new ForbiddenException(REASON.role);
      throw new BadRequestException(REASON[move.reason]);
    }
    const byStaff = !owner;
    if (action === "reapply") {
      const club = await this.clubs.findOne({ _id: row.club_id, status: "active", recruiting: true }, { _id: 1 }).lean();
      if (!club) throw new BadRequestException("Câu lạc bộ chưa mở đợt tuyển thành viên");
    }

    const now = new Date();
    const updated = await this.memberships
      .findOneAndUpdate(
        { _id: row._id, status: from },
        {
          $set: {
            status: move.to,
            ...(byStaff ? { last_comment: comment, decided_at: now, decided_by: new Types.ObjectId(actor.id) } : { member_note: String(note ?? "").trim().slice(0, 1000) }),
            ...(move.to === "pending" && { requested_at: now }),
          },
        },
        { new: true },
      )
      .lean<ClubMembership>();
    if (!updated) throw new BadRequestException(REASON.state);

    await this.records.create({
      subject_type: "membership", subject_id: row._id, user_id: row.user_id, club_id: row.club_id, actor_id: new Types.ObjectId(actor.id),
      action, previous_status: from, new_status: move.to, comment: byStaff ? comment : String(note ?? "").trim().slice(0, 1000),
    });
    await this.roles.syncMember(row.user_id, row.club_id, move.to === "active");

    const club = await this.clubs.findById(row.club_id, { name: 1 }).lean<Club>();
    const vi = club?.name?.vi ?? "";
    const en = club?.name?.en || vi;
    if (byStaff) {
      const notice = STAFF_NOTICES[action]?.(vi, en, comment);
      if (notice) await this.notify.send([row.user_id], { ...notice, type: `membership.${action}`, link: "/tai-khoan/cau-lac-bo" });
    } else if (move.to === "pending" && club) {
      await this.tellApprovers(club, row.user_id);
    }
    await this.audit.write({ actor, action: `membership.${action}`, targetType: "membership", targetId: row._id, detail: `${vi}: ${from} → ${move.to}${comment ? ` — ${comment}` : ""}` });
    return updated;
  }
}

const withNote = (text: string, label: string, comment: string) => (comment ? `${text}\n${label}: ${comment}` : text);

/** Thông báo gửi thành viên khi người phụ trách xử lý (SRS 3.9: kết quả duyệt thành viên) */
const STAFF_NOTICES: Partial<Record<MembershipAction, (vi: string, en: string, comment: string) => Omit<Notice, "type" | "link">>> = {
  approve: (vi, en) => ({
    title: { vi: "Bạn đã được chấp nhận vào câu lạc bộ", en: "You have been accepted into the club" },
    body: { vi: `Chúc mừng! Bạn đã là thành viên của ${vi}.`, en: `Congratulations! You are now a member of ${en}.` },
  }),
  request_info: (vi, en, c) => ({
    title: { vi: "Cần bổ sung thông tin để tham gia câu lạc bộ", en: "More information needed to join the club" },
    body: { vi: withNote(`${vi} cần bạn bổ sung thông tin.`, "Nội dung cần bổ sung", c), en: withNote(`${en} needs more information from you.`, "What is needed", c) },
  }),
  reject: (vi, en, c) => ({
    title: { vi: "Yêu cầu tham gia câu lạc bộ chưa được chấp nhận", en: "Your request to join the club was declined" },
    body: { vi: withNote(`Yêu cầu tham gia ${vi} của bạn chưa được chấp nhận.`, "Lý do", c), en: withNote(`Your request to join ${en} was declined.`, "Reason", c) },
  }),
  suspend: (vi, en, c) => ({
    title: { vi: "Tư cách thành viên đang tạm khóa", en: "Your membership has been suspended" },
    body: { vi: withNote(`Tư cách thành viên của bạn tại ${vi} đang tạm khóa.`, "Lý do", c), en: withNote(`Your membership of ${en} has been suspended.`, "Reason", c) },
  }),
  restore: (vi, en) => ({
    title: { vi: "Tư cách thành viên đã được mở lại", en: "Your membership has been restored" },
    body: { vi: `Bạn tiếp tục là thành viên của ${vi}.`, en: `You are a member of ${en} again.` },
  }),
  end: (vi, en, c) => ({
    title: { vi: "Tư cách thành viên đã chấm dứt", en: "Your membership has ended" },
    body: { vi: withNote(`Tư cách thành viên của bạn tại ${vi} đã chấm dứt.`, "Lý do", c), en: withNote(`Your membership of ${en} has ended.`, "Reason", c) },
  }),
};
