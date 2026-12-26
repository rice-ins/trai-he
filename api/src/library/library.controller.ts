import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { LIBRARY_KINDS, libraryItemSchema, loanDisplay, REVIEW_STATUSES, reviewSchema, type LibraryItemInput, type LoanStatus, type ReviewStatus } from "@clb/shared/domain/library";
import { todayVN } from "@clb/shared/domain/project";
import { M, type BookLoan, type BookReview, type Club, type LibraryCategory, type LibraryItem, type MemberProfile } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { nameKey } from "../auth/register.controller";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { FilesService } from "../files/files.service";
import { NotificationsService } from "../notify/notifications.service";
import { PeopleService } from "../common/people.service";
import { dmy, escapeRegex, isDuplicate, oid, parse } from "../common/util";

const LOAN_DAYS = 14;
const VISIBLE = { published: true, archived_at: null };
const addDays = (n: number) => todayVN(new Date(Date.now() + n * 86400_000));

@Injectable()
export class LibraryService {
  constructor(
    private readonly roles: RolesService,
    private readonly notify: NotificationsService,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.LibraryItem) readonly items: Model<LibraryItem>,
    @InjectModel(M.BookLoan) readonly loans: Model<BookLoan>,
    @InjectModel(M.BookReview) readonly reviews: Model<BookReview>,
    @InjectModel(M.LibraryCategory) readonly categories: Model<LibraryCategory>,
  ) {}

  /** Quản lý thư viện: Ban điều hành, hoặc ban chủ nhiệm của CLB được giao phụ trách thư viện */
  async canManage(userId: string) {
    const r = await this.roles.of(userId);
    if (r.board) return true;
    return r.managed.length > 0 && !!(await this.clubs.exists({ _id: { $in: r.managed }, manages_library: true }));
  }

  async requireManager(user: AuthUser) {
    if (!(await this.canManage(user.id))) throw new ForbiddenException("Bạn không có quyền làm việc này");
  }

  async managers() {
    const clubs = await this.clubs.distinct("_id", { manages_library: true });
    const ids = (await Promise.all(clubs.map((c) => this.roles.managersOf(c)))).flat();
    return ids.length ? ids : this.roles.usersWithGlobal(["super_admin", "board"]);
  }

  /** Bộ lọc tìm kiếm dùng chung cho trang công khai và trang quản trị */
  filter(q: { q?: string; kind?: string; category?: string; author?: string; topic?: string }) {
    const f: Record<string, unknown> = {};
    if (q.kind && (LIBRARY_KINDS as readonly string[]).includes(q.kind)) f.kind = q.kind;
    if (q.category && Types.ObjectId.isValid(q.category)) f.category_id = new Types.ObjectId(q.category);
    if (q.author) f.authors = String(q.author).slice(0, 200);
    if (q.topic) f.topics = String(q.topic).slice(0, 200);
    const text = String(q.q ?? "").trim().slice(0, 100);
    // khớp mọi từ, không cần đúng thứ tự
    const words = nameKey(text).split(/\s+/).filter(Boolean).slice(0, 10);
    if (words.length) f.$and = words.map((w) => ({ search_key: new RegExp(escapeRegex(w)) }));
    return f;
  }

  async ratings(ids: Types.ObjectId[]) {
    const rows = await this.reviews.aggregate<{ _id: Types.ObjectId; n: number; avg: number }>([{ $match: { item_id: { $in: ids }, status: "approved" } }, { $group: { _id: "$item_id", n: { $sum: 1 }, avg: { $avg: "$rating" } } }]);
    const map = new Map(rows.map((r) => [String(r._id), { count: r.n, average: Math.round(r.avg * 10) / 10 }]));
    return (id: Types.ObjectId) => map.get(String(id)) ?? { count: 0, average: 0 };
  }

  async categoryNames() {
    const rows = await this.categories.find().sort({ sort: 1, created_at: 1 }).lean<LibraryCategory[]>();
    return { list: rows.map((c) => ({ id: String(c._id), name: c.name, sort: c.sort })), of: new Map(rows.map((c) => [String(c._id), c.name])) };
  }

  /** Nhắc trả sách: còn ≤ 1 ngày hoặc đã quá hạn, mỗi ngày 1 lần (gọi từ /api/cron/reminders) */
  async remind() {
    const today = todayVN();
    const rows = await this.loans.find({ status: "borrowed", due_date: { $lte: addDays(1), $ne: "" }, reminded_on: { $ne: today } }).limit(2000).lean<BookLoan[]>();
    const items = await this.items.find({ _id: { $in: rows.map((r) => r.item_id) } }, { title: 1 }).lean();
    const titleOf = new Map(items.map((i) => [String(i._id), i.title]));
    for (const l of rows) {
      const late = (l.due_date ?? "") < today;
      const title = titleOf.get(String(l.item_id)) ?? "";
      await this.notify.send([l.user_id], {
        type: late ? "loan.overdue" : "loan.due_soon", link: "/tai-khoan/thu-vien",
        title: late ? { vi: "Sách mượn đã quá hạn trả", en: "Your borrowed book is overdue" } : { vi: "Sắp đến hạn trả sách", en: "Your borrowed book is due soon" },
        body: { vi: `${title}\nHạn trả: ${dmy(l.due_date)}`, en: `${title}\nDue: ${l.due_date}` },
      });
      await this.loans.updateOne({ _id: l._id }, { reminded_on: today });
    }
    return rows.length;
  }
}

/** Quản lý Thư viện mở (SRS 3.6) */
@Controller("api/library")
@UseGuards(AuthGuard)
export class LibraryAdminController {
  constructor(
    private readonly lib: LibraryService,
    private readonly people: PeopleService,
    private readonly files: FilesService,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
  ) {}

  @Get("items")
  async list(@Query() q: Record<string, string>, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const [rows, cats, pendingReviews, requested] = await Promise.all([
      this.lib.items.find({ ...this.lib.filter(q), archived_at: null }).sort({ created_at: -1 }).limit(500).lean<LibraryItem[]>(),
      this.lib.categoryNames(),
      this.lib.reviews.countDocuments({ status: "pending" }),
      this.lib.loans.countDocuments({ status: "requested" }),
    ]);
    return {
      items: rows.map((i) => ({ id: String(i._id), kind: i.kind, title: i.title, authors: i.authors, category: cats.of.get(String(i.category_id))?.vi ?? "", copies_total: i.copies_total, copies_out: i.copies_out, has_file: !!i.file, published: i.published })),
      categories: cats.list, pending_reviews: pendingReviews, requested_loans: requested,
    };
  }

  private data(d: LibraryItemInput) {
    return {
      kind: d.kind, title: d.title, authors: d.authors, topics: d.topics, category_id: d.category_id ? new Types.ObjectId(d.category_id) : null, language: d.language, publisher: d.publisher,
      year: d.year === "" ? null : d.year, intro: { vi: d.intro_vi, en: d.intro_en }, copies_total: d.copies_total, rights: d.rights, rights_note: d.rights_note, file_access: d.file_access, published: d.published,
      search_key: nameKey([d.title, ...d.authors, ...d.topics].join(" ")),
    };
  }

  @Post("items")
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const i = await this.lib.items.create({ ...this.data(parse(libraryItemSchema, body)), created_by: new Types.ObjectId(user.id) });
    await this.audit.write({ actor: user, action: "library.create", targetType: "library_item", targetId: i._id, detail: i.title });
    return { ok: true, id: String(i._id) };
  }

  private async item(id: string) {
    const i = await this.lib.items.findOne({ _id: oid(id), archived_at: null }).lean<LibraryItem>();
    if (!i) throw new NotFoundException("Không tìm thấy");
    return i;
  }

  @Get("items/:id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const [i, cats] = await Promise.all([this.item(id), this.lib.categoryNames()]);
    const { _id, file, search_key: _k, ...rest } = i;
    return { ...rest, id: String(_id), category_id: i.category_id ? String(i.category_id) : "", file: file ? { name: file.name, url: this.files.signDocLink(file.file_id!) } : null, categories: cats.list };
  }

  @Patch("items/:id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const i = await this.item(id);
    const d = this.data(parse(libraryItemSchema, body));
    if (d.rights === "none" && i.file) throw new BadRequestException("Đang có tệp tải về: gỡ tệp trước khi chuyển sang “không chia sẻ tệp”");
    if (d.rights !== "none" && i.file && !d.rights_note) throw new BadRequestException("Cần ghi nguồn hoặc căn cứ của quyền chia sẻ");
    const r = await this.lib.items.updateOne({ _id: i._id, copies_out: { $lte: d.copies_total } }, { $set: d });
    if (!r.matchedCount) throw new BadRequestException(`Đang có ${i.copies_out} bản cho mượn hoặc được giữ, tổng số bản không được nhỏ hơn số này`);
    return { ok: true, id };
  }

  /** Không xoá hẳn (giữ lịch sử mượn, đánh giá) — chỉ ẩn khỏi mọi danh sách */
  @Delete("items/:id")
  async archive(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const i = await this.item(id);
    if (i.copies_out > 0) throw new BadRequestException("Còn bản đang cho mượn hoặc được giữ");
    await this.lib.items.updateOne({ _id: i._id }, { archived_at: new Date(), published: false });
    await this.audit.write({ actor: user, action: "library.archive", targetType: "library_item", targetId: i._id, detail: i.title });
    return { ok: true };
  }

  @Post("items/:id/cover")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 10 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async cover(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const i = await this.item(id);
    if (!file) throw new BadRequestException("Chưa chọn ảnh");
    FilesService.assertAllowed(file, "media");
    if (!file.mimetype.startsWith("image/")) throw new BadRequestException("Bìa phải là ảnh");
    const fid = await this.files.upload("media", file, { library: String(i._id), uploaded_by: user.id });
    await this.lib.items.updateOne({ _id: i._id }, { cover: `/files/media/${fid}/${FilesService.safeName(file.originalname)}` });
    return { ok: true };
  }

  /** Tệp tài liệu số: chỉ nhận khi đã khai quyền chia sẻ và căn cứ (SRS 3.6 — không phân phối trái phép) */
  @Post("items/:id/file")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 20 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async file(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const i = await this.item(id);
    if (i.rights === "none" || !i.rights_note) throw new BadRequestException("Khai báo quyền chia sẻ và ghi rõ nguồn / căn cứ, lưu lại rồi mới tải tệp lên");
    if (!file) throw new BadRequestException("Chưa chọn tệp");
    FilesService.assertAllowed(file, "private_docs");
    const file_id = await this.files.upload("private_docs", file, { library: String(i._id), uploaded_by: user.id });
    await this.lib.items.updateOne({ _id: i._id }, { file: { file_id, name: file.originalname.slice(0, 200) } });
    if (i.file?.file_id) await this.files.remove("private_docs", i.file.file_id);
    await this.audit.write({ actor: user, action: "library.file", targetType: "library_item", targetId: i._id, detail: `${i.title} — ${i.rights}: ${i.rights_note}` });
    return { ok: true };
  }

  @Delete("items/:id/file")
  async removeFile(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const i = await this.item(id);
    if (!i.file?.file_id) throw new NotFoundException("Không tìm thấy");
    await this.lib.items.updateOne({ _id: i._id }, { file: null });
    await this.files.remove("private_docs", i.file.file_id);
    return { ok: true };
  }

  // ---------------------------------------------------------------- thể loại
  @Post("categories")
  async addCategory(@Body() body: { name_vi?: string; name_en?: string }, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const vi = String(body?.name_vi ?? "").trim().slice(0, 100);
    if (!vi) throw new BadRequestException("Cần nhập tên thể loại");
    const c = await this.lib.categories.create({ name: { vi, en: String(body?.name_en ?? "").trim().slice(0, 100) }, sort: await this.lib.categories.countDocuments() });
    return { ok: true, id: String(c._id) };
  }

  @Delete("categories/:id")
  async removeCategory(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    if (await this.lib.items.exists({ category_id: oid(id), archived_at: null })) throw new BadRequestException("Còn sách, tài liệu thuộc thể loại này");
    await this.lib.categories.deleteOne({ _id: oid(id) });
    return { ok: true };
  }

  // ---------------------------------------------------------------- đánh giá
  @Get("reviews")
  async reviews(@Query("status") status: string, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const rows = await this.lib.reviews.find((REVIEW_STATUSES as readonly string[]).includes(status) ? { status: status as ReviewStatus } : {}).sort({ created_at: -1 }).limit(300).lean<BookReview[]>();
    const [nameOf, items] = await Promise.all([this.people.names(rows.map((r) => r.user_id)), this.lib.items.find({ _id: { $in: rows.map((r) => r.item_id) } }, { title: 1 }).lean()]);
    const titleOf = new Map(items.map((i) => [String(i._id), i.title]));
    return rows.map((r) => ({ id: String(r._id), item: titleOf.get(String(r.item_id)) ?? "", name: nameOf(r.user_id)?.name ?? "", rating: r.rating, body: r.body, status: r.status, at: r.created_at }));
  }

  @Post("reviews/:id/:action")
  @HttpCode(200)
  async moderate(@Param() p: { id: string; action: string }, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    if (p.action !== "approve" && p.action !== "hide") throw new NotFoundException("Không tìm thấy");
    const r = await this.lib.reviews.updateOne({ _id: oid(p.id) }, { status: p.action === "approve" ? "approved" : "hidden", decided_by: new Types.ObjectId(user.id) });
    if (!r.matchedCount) throw new NotFoundException("Không tìm thấy");
    return { ok: true };
  }

  // ---------------------------------------------------------------- mượn trả
  @Get("loans")
  async loans(@Query("status") status: string, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const today = todayVN();
    const filter: Record<string, unknown> = status === "overdue" ? { status: "borrowed", due_date: { $lt: today, $ne: "" } } : ["requested", "borrowed", "returned", "rejected", "cancelled"].includes(status) ? { status } : {};
    const rows = await this.lib.loans.find(filter).sort({ created_at: -1 }).limit(500).lean<BookLoan[]>();
    const [nameOf, items] = await Promise.all([this.people.names(rows.map((r) => r.user_id)), this.lib.items.find({ _id: { $in: rows.map((r) => r.item_id) } }, { title: 1 }).lean()]);
    const titleOf = new Map(items.map((i) => [String(i._id), i.title]));
    return rows.map((l) => ({ id: String(l._id), item: titleOf.get(String(l.item_id)) ?? "", person: nameOf(l.user_id), status: l.status, display_status: loanDisplay(l, today), due_date: l.due_date, at: l.created_at, borrowed_at: l.borrowed_at, returned_at: l.returned_at, comment: l.comment }));
  }

  /** lend = giao sách, return = nhận lại, reject = từ chối */
  @Post("loans/:id/:action")
  @HttpCode(200)
  async loan(@Param() p: { id: string; action: string }, @Body() body: { due_date?: string; comment?: string }, @CurrentUser() user: AuthUser) {
    await this.lib.requireManager(user);
    const now = new Date();
    const by = { decided_by: new Types.ObjectId(user.id) };
    const comment = String(body?.comment ?? "").trim().slice(0, 500);
    let from: LoanStatus = "requested";
    let set: Record<string, unknown>;
    if (p.action === "lend") {
      const due = String(body?.due_date || addDays(LOAN_DAYS));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < todayVN()) throw new BadRequestException("Hạn trả không hợp lệ");
      set = { status: "borrowed", borrowed_at: now, due_date: due, ...by };
    } else if (p.action === "return") {
      from = "borrowed";
      set = { status: "returned", returned_at: now, ...by };
    } else if (p.action === "reject") {
      if (!comment) throw new BadRequestException("Cần ghi lý do");
      set = { status: "rejected", comment, ...by };
    } else throw new NotFoundException("Không tìm thấy");
    const l = await this.lib.loans.findOneAndUpdate({ _id: oid(p.id), status: from }, { $set: set }, { new: true }).lean<BookLoan>();
    if (!l) throw new BadRequestException("Đã được xử lý hoặc không còn ở trạng thái này");
    if (p.action !== "lend") await this.lib.items.updateOne({ _id: l.item_id, copies_out: { $gt: 0 } }, { $inc: { copies_out: -1 } });
    const item = await this.lib.items.findById(l.item_id, { title: 1 }).lean();
    const t = item?.title ?? "";
    const N = {
      lend: { title: { vi: "Bạn đã nhận sách mượn", en: "You have borrowed a book" }, body: { vi: `${t}\nHạn trả: ${dmy(l.due_date)}`, en: `${t}\nDue: ${l.due_date}` } },
      return: { title: { vi: "Đã nhận lại sách", en: "Book returned" }, body: { vi: t, en: t } },
      reject: { title: { vi: "Yêu cầu mượn sách chưa được chấp nhận", en: "Your loan request was declined" }, body: { vi: `${t}\nLý do: ${comment}`, en: `${t}\nReason: ${comment}` } },
    }[p.action as "lend" | "return" | "reject"];
    await this.notify.send([l.user_id], { type: `loan.${p.action}`, ...N, link: "/tai-khoan/thu-vien" });
    await this.audit.write({ actor: user, action: `library.${p.action}`, targetType: "book_loan", targetId: l._id, detail: t });
    return { ok: true };
  }
}

/** Thư viện mở phía thành viên: mượn, tải tài liệu, đánh giá — theo tài khoản đang đăng nhập */
@Controller("api/me/library")
@UseGuards(AuthGuard)
export class MyLibraryController {
  constructor(
    private readonly lib: LibraryService,
    private readonly files: FilesService,
    private readonly notify: NotificationsService,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
  ) {}

  private async open(id: string) {
    const i = await this.lib.items.findOne({ _id: oid(id), ...VISIBLE }).lean<LibraryItem>();
    if (!i) throw new NotFoundException("Không tìm thấy");
    return i;
  }

  @Get("loans")
  async mine(@CurrentUser() user: AuthUser) {
    const rows = await this.lib.loans.find({ user_id: oid(user.id) }).sort({ created_at: -1 }).limit(200).lean<BookLoan[]>();
    const items = await this.lib.items.find({ _id: { $in: rows.map((r) => r.item_id) } }, { title: 1, authors: 1 }).lean<LibraryItem[]>();
    const itemOf = new Map(items.map((i) => [String(i._id), i]));
    const today = todayVN();
    return rows.map((l) => ({ id: String(l._id), item_id: String(l.item_id), title: itemOf.get(String(l.item_id))?.title ?? "", authors: itemOf.get(String(l.item_id))?.authors ?? [], status: l.status, display_status: loanDisplay(l, today), due_date: l.due_date, returned_at: l.returned_at, comment: l.comment }));
  }

  /** Trạng thái của mình với 1 cuốn: đang mượn không, đã đánh giá chưa, link tải tệp (có hạn 5 phút) */
  @Get("items/:id")
  async state(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const i = await this.open(id);
    const [loan, review] = await Promise.all([
      this.lib.loans.findOne({ item_id: i._id, user_id: oid(user.id), status: { $in: ["requested", "borrowed"] } }).lean<BookLoan>(),
      this.lib.reviews.findOne({ item_id: i._id, user_id: oid(user.id) }).lean<BookReview>(),
    ]);
    const member = await this.profiles.exists({ user_id: oid(user.id), member_code: { $type: "string" } });
    return { loan: loan ? { id: String(loan._id), status: loan.status, due_date: loan.due_date } : null, review: review ? { rating: review.rating, body: review.body, status: review.status } : null, member: !!member, file_url: i.file?.file_id && (member || i.file_access === "public") ? this.files.signDocLink(i.file.file_id) : "" };
  }

  /** Yêu cầu mượn: giữ 1 bản ngay bằng lệnh nguyên tử, không cho giữ quá số bản có */
  @Post("items/:id/borrow")
  async borrow(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const i = await this.open(id);
    if (!(await this.profiles.exists({ user_id: oid(user.id), member_code: { $type: "string" } }))) throw new ForbiddenException({ message: "Chỉ thành viên mượn được sách", code: "members" });
    const seat = await this.lib.items.updateOne({ _id: i._id, $expr: { $lt: ["$copies_out", "$copies_total"] } }, { $inc: { copies_out: 1 } });
    if (!seat.modifiedCount) throw new BadRequestException({ message: "Hiện không còn bản nào để mượn", code: "noCopies" });
    try {
      await this.lib.loans.create({ item_id: i._id, user_id: oid(user.id) });
    } catch (e) {
      await this.lib.items.updateOne({ _id: i._id }, { $inc: { copies_out: -1 } });
      if (isDuplicate(e)) throw new BadRequestException({ message: "Bạn đang mượn hoặc đã yêu cầu cuốn này", code: "already" });
      throw e;
    }
    await this.notify.send(await this.lib.managers(), { type: "loan.request", email: false, title: { vi: "Có yêu cầu mượn sách", en: "New loan request" }, body: { vi: i.title, en: i.title }, link: "/admin/thu-vien/muon-tra" });
    return { ok: true };
  }

  @Delete("loans/:id")
  async cancel(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const l = await this.lib.loans.findOneAndUpdate({ _id: oid(id), user_id: oid(user.id), status: "requested" }, { $set: { status: "cancelled" } }).lean<BookLoan>();
    if (!l) throw new NotFoundException("Không tìm thấy");
    await this.lib.items.updateOne({ _id: l.item_id, copies_out: { $gt: 0 } }, { $inc: { copies_out: -1 } });
    return { ok: true };
  }

  /** Viết / sửa đánh giá: luôn quay về "chờ duyệt" trước khi hiện công khai */
  @Post("items/:id/review")
  async review(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const i = await this.open(id);
    if (!(await this.profiles.exists({ user_id: oid(user.id), member_code: { $type: "string" } }))) throw new ForbiddenException({ message: "Chỉ thành viên viết được đánh giá", code: "members" });
    const d = reviewSchema.safeParse(body ?? {});
    if (!d.success) throw new BadRequestException({ message: "Đánh giá chưa hợp lệ", code: d.error.issues[0]?.message ?? "invalid" });
    await this.lib.reviews.updateOne({ item_id: i._id, user_id: oid(user.id) }, { $set: { ...d.data, status: "pending" } }, { upsert: true });
    return { ok: true };
  }
}

/** Thư viện mở trên trang công khai (UI09) */
@Controller("api/v1/library")
export class PublicLibraryController {
  constructor(
    private readonly lib: LibraryService,
    private readonly people: PeopleService,
    private readonly files: FilesService,
  ) {}

  private card(i: LibraryItem, category: { vi?: string | null; en?: string | null } | null | undefined, rating: { count: number; average: number }) {
    return { id: String(i._id), kind: i.kind, title: i.title, authors: i.authors, topics: i.topics, category: category ?? null, cover: i.cover, language: i.language, year: i.year, copies_total: i.copies_total, copies_left: Math.max(0, i.copies_total - i.copies_out), has_file: !!i.file, rating };
  }

  @Get()
  async list(@Query() q: Record<string, string>) {
    const limit = 24;
    const page = Math.max(Number(q.page) || 1, 1);
    const filter = { ...this.lib.filter(q), ...VISIBLE };
    const [rows, total, cats, topics] = await Promise.all([
      this.lib.items.find(filter).sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit).lean<LibraryItem[]>(),
      this.lib.items.countDocuments(filter),
      this.lib.categoryNames(),
      this.lib.items.distinct("topics", VISIBLE),
    ]);
    const ratingOf = await this.lib.ratings(rows.map((r) => r._id));
    return { items: rows.map((i) => this.card(i, cats.of.get(String(i.category_id)), ratingOf(i._id))), total, page, pages: Math.max(1, Math.ceil(total / limit)), categories: cats.list, topics: (topics as string[]).sort((a, b) => a.localeCompare(b, "vi")).slice(0, 60) };
  }

  @Get(":id")
  async one(@Param("id") id: string) {
    const i = await this.lib.items.findOne({ _id: oid(id), ...VISIBLE }).lean<LibraryItem>();
    if (!i) throw new NotFoundException("Không tìm thấy");
    const [cats, ratingOf, reviews] = await Promise.all([this.lib.categoryNames(), this.lib.ratings([i._id]), this.lib.reviews.find({ item_id: i._id, status: "approved" }).sort({ created_at: -1 }).limit(100).lean<BookReview[]>()]);
    const nameOf = await this.people.names(reviews.map((r) => r.user_id));
    // chỉ hiện tên gọi (chữ cuối), không hiện họ tên đầy đủ hay email của học sinh
    const short = (n: string) => (n.includes("@") ? "" : (n.trim().split(/\s+/).pop() ?? ""));
    return {
      ...this.card(i, cats.of.get(String(i.category_id)), ratingOf(i._id)), intro: i.intro, publisher: i.publisher, rights: i.rights, rights_note: i.rights_note, file_name: i.file?.name ?? "", file_access: i.file_access,
      file_url: i.file?.file_id && i.file_access === "public" ? this.files.signDocLink(i.file.file_id) : "",
      reviews: reviews.map((r) => ({ id: String(r._id), name: short(nameOf(r.user_id)?.name ?? ""), rating: r.rating, body: r.body, at: r.created_at })),
    };
  }
}
