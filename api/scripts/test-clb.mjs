// node scripts/test-clb.mjs [phần] [cổng] — chạy API thật trên 1 MongoDB tạm (trong bộ nhớ), thử các luồng và phân quyền, rồi xoá.
// phần: nen (mặc định: Đợt 0–2), dot3, dot4, dot5. `npm test` chạy mọi phần cùng lúc (scripts/run-tests.mjs).
// Không cần cài MongoDB, không đụng tới database thật. Lỗi → thoát mã 1.
import { spawn, spawnSync } from "node:child_process";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { MongoMemoryServer } from "mongodb-memory-server";

const SUITE = process.argv[2] ?? "nen";
const PORT = Number(process.argv[3] ?? 4111);
const BASE = `http://127.0.0.1:${PORT}`;
const APP = "http://localhost:3000";
const ADMIN = { email: "admin@x.vn", password: "matkhau123" };

const mongod = await MongoMemoryServer.create();
const MONGODB_URI = mongod.getUri("clb_test");
const env = { ...process.env, MONGODB_URI, API_PORT: String(PORT), JWT_SECRET: "test-secret", APP_URL: APP, WEB_SECRET: "web-secret", CRON_SECRET: "cron-secret", TRUST_PROXY: "0", SMTP_HOST: "", RESEND_API_KEY: "", BREVO_API_KEY: "", R2_BUCKET: "" };

// ---------------------------------------------------------------- dữ liệu: chạy đúng script seed (2 lần → không tạo trùng)
for (let i = 0; i < 2; i++) {
  const r = spawnSync(process.execPath, ["scripts/seed.mjs", ADMIN.email, ADMIN.password], { env, encoding: "utf8" });
  if (r.status !== 0) {
    console.log(r.stdout, r.stderr);
    await mongod.stop();
    throw new Error("seed lỗi");
  }
}
await mongoose.connect(MONGODB_URI);
const db = mongoose.connection.db;
const hash = await bcrypt.hash("matkhau123", 4);
const mk = async (email, extra = {}) => (await db.collection("users").insertOne({ email, password_hash: hash, password_changed_at: null, account_status: "active", email_verified_at: new Date(), created_at: new Date(), ...extra })).insertedId;
const U = { board: await mk("board@x.vn"), member: await mk("member@x.vn"), locked: await mk("locked@x.vn", { account_status: "locked" }) };
await db.collection("role_assignments").insertOne({ user_id: U.board, role: "board", scope: "global", scope_id: null });
const site = await db.collection("sites").findOne({ slug: "clb" });

// ---------------------------------------------------------------- chạy API
let logs = "";
const server = spawn(process.execPath, ["dist/main.js"], { env, stdio: ["ignore", "pipe", "pipe"] });
server.stdout.on("data", (d) => (logs += d));
server.stderr.on("data", (d) => (logs += d));
const cleanup = async () => {
  server.kill();
  await mongoose.disconnect();
  await mongod.stop();
};
for (let i = 0; ; i++) {
  if (await fetch(`${BASE}/api/auth/me`).then(() => true, () => false)) break;
  if (i > 100) {
    console.log(logs);
    await cleanup();
    throw new Error("API không khởi động được (đã chạy nest build chưa?)");
  }
  await new Promise((r) => setTimeout(r, 200));
}

const call = async (token, method, path, body, headers = {}) => {
  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body && !isForm && { "content-type": "application/json" }), ...headers },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json };
};
const login = async (email, password = "matkhau123") => (await call(null, "POST", "/api/auth/login", { email, password }));

/** Nội dung tệp thử có vài byte đầu đúng với loại tệp (API kiểm tra cả nội dung) */
const bytes = (type) => ({ "image/png": Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 1, 2, 3), "image/jpeg": Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 1), "application/pdf": "%PDF-1.4 thu" })[type] ?? "x";

let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "✔" : "✘"} ${name}`);
  if (!ok) {
    failed++;
    if (detail !== undefined) console.log("   ", JSON.stringify(detail));
  }
};

try {
  // ------------------------------------------------------------ đăng nhập
  const a = await login(ADMIN.email);
  check("Super Admin đăng nhập được", a.status === 200 && !!a.json.token, a);
  const T = { admin: a.json.token, board: (await login("board@x.vn")).json.token, member: (await login("member@x.vn")).json.token };
  if (SUITE !== "nen") {
    const { run } = await import(`./test-${SUITE}.mjs`);
    const clubList = (await call(T.admin, "GET", "/api/clubs")).json.filter((c) => c.status === "active");
    // tạo nhanh 1 tài khoản đã có hồ sơ; clubs = CLB đang hoạt động; roles = [[vai trò, phạm vi, id]]
    let seq = 0;
    const id = (v) => new mongoose.Types.ObjectId(v);
    const person = async (email, name, clubs = [], roles = []) => {
      const uid = await mk(email);
      await db.collection("member_profiles").insertOne({ user_id: uid, member_code: `LUYT-T-${++seq}`, full_name: name, name_key: name.toLowerCase(), school: "THPT Thử", level: "thpt", province: "Hà Nội", locale: "vi", created_at: new Date() });
      for (const c of clubs) {
        await db.collection("club_memberships").insertOne({ user_id: uid, club_id: id(c), status: "active", created_at: new Date() });
        await db.collection("role_assignments").insertOne({ user_id: uid, role: "member", scope: "club", scope_id: id(c) });
      }
      for (const [role, scope, sid] of roles) await db.collection("role_assignments").insertOne({ user_id: uid, role, scope, scope_id: sid ? id(sid) : null });
      return { id: String(uid), token: (await login(email)).json.token };
    };
    const unread = async (p, type) => (await call(p.token ?? p, "GET", "/api/me/notifications?limit=200")).json.filter((n) => n.type === type).length;
    const pdf = (name = "tep.pdf", type = "application/pdf") => {
      const fd = new FormData();
      fd.append("file", new Blob(["%PDF-1.4 thu"], { type }), name);
      return fd;
    };
    await run({ call, check, login, db, mk, person, unread, pdf, id, T, clubList, BASE, CRON: "cron-secret" });
  } else {
  check("Sai mật khẩu → 401", (await login(ADMIN.email, "sai-mat-khau")).status === 401);
  check("Tài khoản bị khoá → 401", (await login("locked@x.vn")).status === 401);
  check("Chưa đăng nhập → 401", (await call(null, "GET", "/api/auth/me")).status === 401);

  let r = await call(T.admin, "GET", "/api/auth/me");
  check("me: Super Admin có vai trò, vào được quản trị, CMS owner", r.json.staff === true && r.json.cms === "owner" && r.json.roles?.[0]?.role === "super_admin", r.json);
  r = await call(T.board, "GET", "/api/auth/me");
  check("me: Ban điều hành là CMS editor", r.json.cms === "editor" && r.json.staff === true, r.json);
  r = await call(T.member, "GET", "/api/auth/me");
  check("me: tài khoản thường không có quyền quản trị", r.json.staff === false && r.json.cms === null && r.json.roles.length === 0, r.json);

  // ------------------------------------------------------------ CLB
  r = await call(null, "GET", "/api/v1/clubs");
  check("Seed 2 lần vẫn đúng 6 CLB, đúng thứ tự", r.json.length === 6 && r.json[0].club_code === "CLUB01" && r.json[5].name.en === "Innovation & Entrepreneurship Club", r.json);
  check("Chi tiết CLB theo slug", (await call(null, "GET", "/api/v1/clubs/thu-vien-mo")).json.club_code === "CLUB03");
  await db.collection("clubs").updateOne({ club_code: "CLUB06" }, { $set: { status: "archived" } });
  check("CLB đã ngừng không hiện công khai", (await call(null, "GET", "/api/v1/clubs")).json.length === 5 && (await call(null, "GET", "/api/v1/clubs/sang-tao-khoi-nghiep")).status === 404);

  // ------------------------------------------------------------ quản trị CLB (Super Admin / Ban điều hành)
  const clubBody = (extra = {}) => ({ club_code: "CLUB07", slug: "the-thao", name: { vi: "CLB Thể thao", en: "Sports Club" }, status: "active", recruiting: true, sort: 7, ...extra });
  check("Tài khoản thường xem danh sách quản trị CLB → 403", (await call(T.member, "GET", "/api/clubs")).status === 403);
  check("Tài khoản thường tạo CLB → 403", (await call(T.member, "POST", "/api/clubs", clubBody())).status === 403);
  check("Chưa đăng nhập tạo CLB → 401", (await call(null, "POST", "/api/clubs", clubBody())).status === 401);
  r = await call(T.board, "GET", "/api/clubs");
  check("Ban điều hành thấy cả CLB đã ngừng", r.json.length === 6 && r.json.some((c) => c.status === "archived"), r.json.length);
  const club1 = r.json.find((c) => c.club_code === "CLUB01");
  check("Seed điền mô tả ban đầu cho CLB", club1.summary.vi.length > 0 && club1.goals.en.length > 0, club1.summary);
  r = await call(T.board, "POST", "/api/clubs", clubBody());
  check("Ban điều hành tạo CLB mới không cần sửa code", r.status === 201 && !!r.json.id, r);
  const newClub = r.json.id;
  check("CLB mới hiện công khai", (await call(null, "GET", "/api/v1/clubs/the-thao")).json.name?.en === "Sports Club");
  check("Trùng mã CLB → 400", (await call(T.board, "POST", "/api/clubs", clubBody({ slug: "the-thao-2" }))).status === 400);
  check("Thiếu tên tiếng Việt → 400", (await call(T.board, "POST", "/api/clubs", clubBody({ club_code: "CLUB08", slug: "x", name: { vi: "", en: "X" } }))).status === 400);
  check("Mã đường dẫn sai định dạng → 400", (await call(T.board, "POST", "/api/clubs", clubBody({ club_code: "CLUB08", slug: "Có Dấu" }))).status === 400);
  r = await call(T.admin, "PATCH", `/api/clubs/${newClub}`, clubBody({ status: "paused", recruiting: false, hack: "x", _id: "000000000000000000000000" }));
  const saved = await db.collection("clubs").findOne({ club_code: "CLUB07" });
  check("Sửa CLB: tạm dừng, bỏ trường lạ", r.status === 200 && saved.status === "paused" && saved.recruiting === false && !("hack" in saved) && String(saved._id) === newClub, saved);
  check("CLB tạm dừng vẫn hiện công khai (kèm trạng thái)", (await call(null, "GET", "/api/v1/clubs/the-thao")).json.status === "paused");
  await call(T.admin, "PATCH", `/api/clubs/${newClub}`, clubBody({ status: "archived" }));
  check("CLB ngừng hoạt động ẩn khỏi trang công khai nhưng còn trong dữ liệu", (await call(null, "GET", "/api/v1/clubs/the-thao")).status === 404 && (await call(T.admin, "GET", `/api/clubs/${newClub}`)).json.status === "archived");
  check("Sửa CLB không tồn tại → 404", (await call(T.admin, "PATCH", "/api/clubs/000000000000000000000000", clubBody({ club_code: "CLUB09", slug: "y" }))).status === 404);

  // ------------------------------------------------------------ CMS + phân quyền
  check("Tài khoản thường không thấy site nào", (await call(T.member, "GET", "/api/sites")).json.length === 0);
  check("Tài khoản thường mở site → 404", (await call(T.member, "GET", "/api/sites/clb")).status === 404);
  check("Tài khoản thường lưu nội dung → 404", (await call(T.member, "PUT", "/api/sites/clb/entries/about/_", { data: {} })).status === 404);
  check("Ban điều hành thấy site (editor)", (await call(T.board, "GET", "/api/sites/clb")).json.role === "editor");
  check("Ban điều hành sửa cài đặt site → 403", (await call(T.board, "PATCH", "/api/sites/clb", { name: "x" })).status === 403);

  r = await call(T.board, "PUT", "/api/sites/clb/entries/about/_", { data: { mission: { vi: "Sứ mệnh", en: "Mission" } } });
  check("Lưu singleton song ngữ", r.status === 200, r);
  r = await call(T.board, "PUT", "/api/sites/clb/entries/news/tin-dau-tien", { data: { title: { vi: "Tin đầu tiên", en: "" }, date: "2026-12-26" } });
  check("Lưu tin tức", r.status === 200, r);
  r = await call(T.board, "PUT", "/api/sites/clb/entries/news/thieu-tieu-de", { data: { title: { vi: "", en: "x" }, date: "2026-12-26" } });
  check("Thiếu tiêu đề tiếng Việt → 400", r.status === 400, r);
  await call(T.board, "PUT", "/api/sites/clb/entries/news/tin-nhap", { data: { title: { vi: "Nháp", en: "" }, date: "2026-12-26" }, published: false });
  r = await call(null, "GET", "/api/v1/sites/clb/content");
  check("Seed ghi nội dung ban đầu cho trang chủ, giới thiệu, bảo trợ", r.json.singletons.home?.intro?.title?.vi.length > 0 && r.json.singletons.sponsor?.role?.en.length > 0, Object.keys(r.json.singletons));
  check("Nội dung công khai: có bài đã xuất bản, không có bài ẩn", r.json.singletons.about.mission.en === "Mission" && r.json.collections.news.length === 1 && r.json.collections.news[0].slug === "tin-dau-tien", r.json);

  r = await call(T.admin, "PATCH", "/api/sites/clb", { name: "Tên mới" });
  const after = await db.collection("sites").findOne({ slug: "clb" });
  check("Cài đặt site: gửi thiếu trường không làm mất địa chỉ web", r.status === 200 && after.name === "Tên mới" && after.site_url === site.site_url && after.revalidate_url === site.revalidate_url, after);

  r = await call(T.admin, "GET", "/api/sites/clb/members");
  check("Trang thành viên liệt kê Super Admin + Ban điều hành (tự động)", r.json.length === 2 && r.json.every((m) => m.auto), r.json);

  // ------------------------------------------------------------ tải file
  const upload = (name, type, token = T.board) => {
    const fd = new FormData();
    fd.append("file", new Blob([bytes(type)], { type }), name);
    return call(token, "POST", "/api/sites/clb/media", fd);
  };
  r = await upload("anh.png", "image/png");
  check("API báo sống khi DB chạy", (await call(null, "GET", "/api/health")).json.ok === true);
  const fake = new FormData();
  fake.append("file", new Blob(["MZ chuong trinh"], { type: "application/pdf" }), "hop-dong.pdf");
  check("Tệp đổi đuôi (nội dung không phải PDF) bị từ chối", (await call(T.board, "POST", "/api/sites/clb/media", fake)).status === 400);
  check("Tải ảnh png", r.status === 201 && r.json.path.startsWith("/files/media/"), r);
  check("Ảnh công khai đọc được", (await fetch(BASE + r.json.path)).status === 200);
  check("Tải file html → 400", (await upload("trang.html", "text/html")).status === 400);
  check("Đuôi png nhưng kiểu html → 400", (await upload("gia.png", "text/html")).status === 400);
  check("Đuôi svg → 400", (await upload("hinh.svg", "image/svg+xml")).status === 400);
  check("Tài khoản thường tải file → 404", (await upload("anh.png", "image/png", T.member)).status === 404);
  check("Link tệp riêng tư sai → 404", (await fetch(`${BASE}/files/docs/abc`)).status === 404);

  // ------------------------------------------------------------ form liên hệ
  const form = (body, headers = {}) => call(null, "POST", "/api/v1/sites/clb/forms/contact", body, headers);
  const web = (ip) => ({ "x-web-secret": "web-secret", "x-client-ip": ip });
  const good = { fullName: "Nguyễn Văn A", email: "a@x.vn", message: "Xin chào" };
  check("Gửi form liên hệ", (await form(good, web("1.1.1.1"))).json.ok === true);
  check("Thiếu nội dung → 400", (await form({ ...good, message: "" }, web("1.1.1.2"))).status === 400);
  check("Email sai → 400", (await form({ ...good, email: "khong-phai-email" }, web("1.1.1.3"))).status === 400);
  check("Form không tồn tại → 404", (await call(null, "POST", "/api/v1/sites/clb/forms/khong-co", good)).status === 404);
  check("Trang lạ gửi form → 403", (await form(good, { origin: "https://trang-la.vn" })).status === 403);
  await form({ ...good, website: "bot" }, web("1.1.1.4"));
  await form({ ...good, request_id: "req-12345678" }, web("1.1.1.5"));
  r = await form({ ...good, request_id: "req-12345678" }, web("1.1.1.6"));
  const subs = await db.collection("submissions").find({}).toArray();
  check("Bot (ô bẫy) không được lưu, gửi trùng mã không lưu 2 lần", r.json.duplicate === true && subs.length === 2, subs.length);
  check("Chỉ lưu trường đã khai báo", !("website" in subs[0].data) && subs[0].data.fullName === good.fullName, subs[0].data);

  const report = (b) => call(null, "POST", "/api/v1/sites/clb/forms/report", b, web("1.1.1.9"));
  check("Báo cáo nội dung không cần email; Ban điều hành được báo", (await report({ kind: "noi-dung", page: "/vi/tin-tuc/x", message: "Ảnh chưa xin phép" })).status === 201 && (await call(T.board, "GET", "/api/me/notifications")).json.some((n) => n.type === "report.new"));
  check("Báo cáo sai loại / thiếu nội dung → 400", (await report({ kind: "khac", message: "x" })).status === 400 && (await report({ kind: "su-co", message: "" })).status === 400);
  await db.collection("submissions").deleteMany({ form_type: "report" });

  // tự đặt x-forwarded-for / x-client-ip (không có khoá) không né được giới hạn 5 lần / phút
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await form(good, { "x-forwarded-for": `9.9.9.${i}`, "x-client-ip": `8.8.8.${i}` })).status);
  check("Giả IP không né được giới hạn tần suất", codes.slice(0, 5).every((c) => c === 201) && codes[5] === 429 && codes[6] === 429, codes);

  r = await call(T.board, "GET", "/api/sites/clb/submissions?form=contact&limit=50");
  check("Quản trị xem danh sách liên hệ", r.status === 200 && r.json.length === subs.length + 5, r.json.length);
  r = await call(T.board, "PATCH", `/api/sites/clb/submissions/${r.json[0].id}`, { status: "da-lien-he" });
  check("Đổi trạng thái liên hệ", r.json.status === "da-lien-he", r);
  check("Tài khoản thường xem liên hệ → 404", (await call(T.member, "GET", "/api/sites/clb/submissions")).status === 404);

  // ============================================================ ĐỢT 2: thành viên
  const clubList = (await call(T.admin, "GET", "/api/clubs")).json.filter((c) => c.status === "active");
  const [C1, C2, C3] = clubList.map((c) => c.id);
  const reg = (extra = {}) => ({
    full_name: "Nguyễn Thị Hoa", dob: "2000-05-20", email: "hoa@x.vn", password: "matkhau123", phone: "0901234567", school: "THPT Chu Văn An", level: "thpt",
    province: "Hà Nội", club_ids: [C1, C2], interests: ["doc-sach"], bio: "", consent: true, locale: "vi", ...extra,
  });
  const post = (path, body, token = null) => call(token, "POST", path, body, { "x-web-secret": "web-secret", "x-client-ip": `7.7.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  const codeFor = async (email) => {
    for (let i = 0; i < 50; i++) {
      const m = [...logs.matchAll(new RegExp(`email tới ${email.replace(".", "\\.")}: "(\\d{6}) `, "g"))].pop();
      if (m) return m[1];
      await new Promise((r) => setTimeout(r, 100));
    }
    return "";
  };

  // --- TC01 / TC02: đăng ký, xác thực email, email trùng
  r = await post("/api/auth/register", reg());
  check("TC01 Đăng ký bằng email mới → tạo tài khoản, gửi mã xác thực", r.status === 200 && r.json.ok && r.json.email === "hoa@x.vn", r);
  check("Chưa xác thực email thì chưa đăng nhập được (mã unverified)", (await login("hoa@x.vn")).json.code === "unverified");
  check("Chưa xác thực thì chưa có yêu cầu tham gia CLB nào", (await db.collection("club_memberships").countDocuments({})) === 0);
  check("Mã sai → 400", (await post("/api/auth/verify-email", { email: "hoa@x.vn", code: "000000" })).json.code === "code");
  const code = await codeFor("hoa@x.vn");
  r = await post("/api/auth/verify-email", { email: "hoa@x.vn", code });
  check("Nhập đúng mã → kích hoạt, có mã thành viên, đăng nhập luôn", r.status === 200 && /^LUYT-\d{4}-0001$/.test(r.json.member_code) && !!r.json.token, r.json);
  T.hoa = r.json.token;
  check("Mã chỉ dùng được 1 lần", (await post("/api/auth/verify-email", { email: "hoa@x.vn", code })).status === 400);
  check("TC02 Đăng ký email đã tồn tại → báo lỗi", (await post("/api/auth/register", reg())).json.code === "emailTaken");
  check("Đăng ký bằng email của tài khoản quản trị → báo lỗi, không ghi đè mật khẩu", (await post("/api/auth/register", reg({ email: ADMIN.email }))).status === 409 && (await login(ADMIN.email)).status === 200);
  check("Mật khẩu ngắn → mã lỗi password", (await post("/api/auth/register", reg({ email: "b@x.vn", password: "123" }))).json.code === "password");
  check("Không chọn CLB → mã lỗi clubs", (await post("/api/auth/register", reg({ email: "b@x.vn", club_ids: [] }))).json.code === "clubs");
  check("Không đồng ý chính sách → mã lỗi consent", (await post("/api/auth/register", reg({ email: "b@x.vn", consent: false }))).json.code === "consent");
  check("Dưới 18 tuổi thiếu phụ huynh → mã lỗi guardianRequired", (await post("/api/auth/register", reg({ email: "b@x.vn", dob: "2012-01-01" }))).json.code === "guardianRequired");
  r = await post("/api/auth/register", reg({ email: "nam@x.vn", full_name: "Trần Văn Nam", dob: "2012-01-01", level: "thcs", school: "THCS Giảng Võ", club_ids: [C2], locale: "en", guardian: { full_name: "Trần Văn Bố", relationship: "Bố", phone: "0912345678", email: "", consent: true } }));
  check("Dưới 18 tuổi có phụ huynh đồng ý → đăng ký được", r.status === 200, r);
  r = await post("/api/auth/verify-email", { email: "nam@x.vn", code: await codeFor("nam@x.vn") });
  T.nam = r.json.token;
  check("Mã thành viên tăng dần", /-0002$/.test(r.json.member_code ?? ""), r.json);
  check("Lưu thông tin phụ huynh", (await db.collection("guardians").findOne({ full_name: "Trần Văn Bố" }))?.consent_at instanceof Date);
  r = await post("/api/auth/register", reg({ email: "cho@x.vn", full_name: "Người Chờ" }));
  r = await post("/api/auth/register", reg({ email: "cho@x.vn", full_name: "Người Chờ Đổi Tên" }));
  check("Email chưa xác thực được đăng ký lại (ghi đè), không tạo trùng tài khoản", r.status === 200 && (await db.collection("users").countDocuments({ email: "cho@x.vn" })) === 1);

  // --- TC03: 2 CLB → 2 yêu cầu độc lập
  r = await call(T.hoa, "GET", "/api/me");
  const mine = r.json.memberships;
  check("TC03 Chọn 2 CLB → 2 yêu cầu tham gia độc lập, đều chờ duyệt", mine.length === 2 && mine.every((m) => m.status === "pending") && mine[0].club.id !== mine[1].club.id, mine);
  check("Dashboard thành viên: hồ sơ, mã, thông báo chào mừng, tiến trình hồ sơ", r.json.profile.member_code && r.json.unread === 1 && r.json.completeness > 50 && r.json.completeness < 100 && !("pending_club_ids" in r.json.profile && r.json.profile.pending_club_ids), r.json);
  const mHoa1 = mine.find((m) => m.club.id === C1).id;
  const mHoa2 = mine.find((m) => m.club.id === C2).id;
  const hoaId = r.json.profile.user_id;

  // --- phân quyền theo CLB: chủ nhiệm CLB 1
  U.leader = await mk("leader@x.vn");
  check("Ban điều hành cấp vai trò chủ nhiệm cho CLB 1", (await call(T.board, "POST", "/api/roles", { email: "leader@x.vn", role: "club_leader", club_id: C1 })).status === 201);
  check("Ban điều hành không cấp được vai trò toàn hệ thống → 403", (await call(T.board, "POST", "/api/roles", { email: "leader@x.vn", role: "board" })).status === 403);
  check("Tài khoản thường không cấp được vai trò → 403", (await call(T.member, "POST", "/api/roles", { email: "x@x.vn", role: "club_leader", club_id: C1 })).status === 403);
  check("Vai trò theo CLB thiếu CLB → 400", (await call(T.admin, "POST", "/api/roles", { email: "leader@x.vn", role: "club_vice" })).status === 400);
  check("Cấp trùng vai trò → 400", (await call(T.admin, "POST", "/api/roles", { email: "leader@x.vn", role: "club_leader", club_id: C1 })).status === 400);
  T.leader = (await login("leader@x.vn")).json.token;
  r = await call(T.admin, "GET", "/api/roles");
  const superRow = r.json.items.find((i) => i.role === "super_admin");
  check("Super Admin không tự gỡ vai trò của mình", superRow.removable === false && (await call(T.admin, "DELETE", `/api/roles/${superRow.id}`)).status === 400);

  r = await call(T.leader, "GET", "/api/members");
  check("Chủ nhiệm CLB 1 chỉ thấy thành viên có liên quan CLB 1, chỉ thấy phần CLB 1", r.json.total === 1 && r.json.items[0].email === "hoa@x.vn" && r.json.items[0].memberships.length === 1 && r.json.all === false && r.json.clubs.length === 1, r.json);
  check("TC05 Chủ nhiệm CLB 1 lọc theo CLB khác → 404", (await call(T.leader, "GET", `/api/members?club=${C2}`)).status === 404);
  const namId = (await db.collection("users").findOne({ email: "nam@x.vn" }))._id.toString();
  check("TC05 Chủ nhiệm CLB 1 mở hồ sơ thành viên chỉ thuộc CLB 2 → 404", (await call(T.leader, "GET", `/api/members/${namId}`)).status === 404);
  check("TC05 Chủ nhiệm CLB 1 duyệt yêu cầu của CLB 2 → 404", (await call(T.leader, "POST", `/api/members/memberships/${mHoa2}/decision`, { action: "approve" })).status === 404);
  check("Chủ nhiệm CLB không khoá được tài khoản → 403", (await call(T.leader, "POST", `/api/members/${hoaId}/lock`, { locked: true, reason: "x" })).status === 403);
  check("Chủ nhiệm CLB không xem được nhật ký, phân quyền → 403", (await call(T.leader, "GET", "/api/admin/audit")).status === 403 && (await call(T.leader, "GET", "/api/roles")).status === 403);

  // --- TC04: thành viên không xem / sửa được dữ liệu của người khác
  check("TC04 Thành viên gọi API quản lý thành viên → 403", (await call(T.hoa, "GET", "/api/members")).status === 403 && (await call(T.hoa, "GET", `/api/members/${namId}`)).status === 403);
  check("TC04 Thành viên tự duyệt yêu cầu của mình → 403", (await call(T.hoa, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "approve" })).status === 403);
  check("TC04 Thành viên thao tác trên yêu cầu của người khác → 404", (await call(T.nam, "POST", `/api/me/memberships/${mHoa1}/leave`, {})).status === 404);
  check("Thành viên không gọi được thao tác của người duyệt qua khu thành viên → 404", (await call(T.hoa, "POST", `/api/me/memberships/${mHoa1}/approve`, {})).status === 404);
  check("Chưa đăng nhập → 401", (await call(null, "GET", "/api/me")).status === 401 && (await call(null, "GET", "/api/members")).status === 401);

  // --- duyệt
  check("Yêu cầu bổ sung phải có nội dung → 400", (await call(T.leader, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "request_info" })).status === 400);
  r = await call(T.leader, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "request_info", comment: "Bổ sung lớp đang học" });
  check("Chủ nhiệm yêu cầu bổ sung", r.json.status === "need_info" && r.json.last_comment === "Bổ sung lớp đang học", r);
  r = await call(T.hoa, "POST", `/api/me/memberships/${mHoa1}/resubmit`, { note: "Em học lớp 12A1" });
  check("Thành viên gửi lại → chờ duyệt", r.json.status === "pending" && r.json.member_note === "Em học lớp 12A1", r);
  r = await call(T.leader, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "approve" });
  check("Chủ nhiệm chấp nhận → đang hoạt động", r.json.status === "active", r);
  check("Duyệt lần nữa → 400 (đã xử lý)", (await call(T.board, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "approve" })).status === 400);
  r = await call(T.hoa, "GET", "/api/auth/me");
  check("Được duyệt → có vai trò thành viên của đúng CLB", r.json.roles.length === 1 && r.json.roles[0].role === "member" && r.json.roles[0].scope_id === C1 && r.json.staff === false, r.json);
  check("Từ chối phải có lý do → 400", (await call(T.board, "POST", `/api/members/memberships/${mHoa2}/decision`, { action: "reject" })).status === 400);
  r = await call(T.board, "POST", `/api/members/memberships/${mHoa2}/decision`, { action: "reject", comment: "CLB đã đủ người" });
  check("Ban điều hành từ chối, lưu lý do", r.json.status === "rejected", r);
  r = await call(T.hoa, "GET", "/api/me/notifications");
  check("Thành viên nhận thông báo kết quả duyệt (có lý do từ chối)", r.json.length === 4 && r.json[0].type === "membership.reject" && r.json[0].body.vi.includes("CLB đã đủ người") && r.json.some((n) => n.type === "membership.approve"), r.json.map((n) => n.type));
  await call(T.hoa, "POST", "/api/me/notifications/read", { all: true });
  check("Đánh dấu đã đọc", (await call(T.hoa, "GET", "/api/me")).json.unread === 0);
  r = await call(T.leader, "GET", "/api/me/notifications");
  check("Chủ nhiệm nhận thông báo khi thành viên gửi lại yêu cầu", r.status === 200 && r.json.filter((n) => n.type === "membership.request").length === 1, r.json);
  check("Yêu cầu gửi lúc CLB chưa có chủ nhiệm → báo Ban điều hành và Super Admin", (await call(T.board, "GET", "/api/me/notifications")).json.filter((n) => n.type === "membership.request").length >= 2);
  r = await call(T.admin, "GET", `/api/members/${hoaId}`);
  check("Lịch sử tham gia ghi đủ: ai, từ đâu sang đâu, lời nhắn", r.json.history.length === 6 && r.json.history.some((h) => h.action === "reject" && h.comment === "CLB đã đủ người" && h.actor === "board@x.vn" && h.previous_status === "pending" && h.new_status === "rejected"), r.json.history);
  check("Hồ sơ không trả mật khẩu", !JSON.stringify(r.json).includes("password"));

  // --- tham gia thêm / đăng ký lại / rời / khoá
  r = await call(T.hoa, "GET", "/api/me/clubs-open");
  check("CLB còn mở để xin tham gia thêm không gồm CLB đã có yêu cầu", r.json.length === clubList.length - 2 && !r.json.some((c) => c.id === C1 || c.id === C2), r.json.length);
  check("Thành viên xin tham gia thêm CLB", (await call(T.hoa, "POST", "/api/me/memberships", { club_id: C3 })).json.status === "pending");
  check("Xin lại CLB đang chờ duyệt → 400", (await call(T.hoa, "POST", "/api/me/memberships", { club_id: C3 })).status === 400);
  check("Bị từ chối → đăng ký lại được", (await call(T.hoa, "POST", `/api/me/memberships/${mHoa2}/reapply`, {})).json.status === "pending");
  await db.collection("clubs").updateOne({ _id: new mongoose.Types.ObjectId(C2) }, { $set: { recruiting: false } });
  check("Đăng ký vào CLB đã đóng tuyển → mã lỗi clubs", (await post("/api/auth/register", reg({ email: "c@x.vn", club_ids: [C2] }))).json.code === "clubs");
  await db.collection("clubs").updateOne({ _id: new mongoose.Types.ObjectId(C2) }, { $set: { recruiting: true } });
  check("Tạm khoá phải có lý do; khoá xong mất vai trò thành viên", (await call(T.leader, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "suspend" })).status === 400 && (await call(T.leader, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "suspend", comment: "Vi phạm nội quy" })).json.status === "suspended" && (await call(T.hoa, "GET", "/api/auth/me")).json.roles.length === 0);
  check("Mở khoá → hoạt động lại", (await call(T.leader, "POST", `/api/members/memberships/${mHoa1}/decision`, { action: "restore" })).json.status === "active");
  r = await call(T.board, "POST", `/api/members/${namId}/memberships`, { club_id: C1 });
  check("Người phụ trách đưa thành viên vào thêm CLB", r.status === 201 && r.json.status === "active", r);
  check("Chủ nhiệm CLB 1 không thêm được thành viên vào CLB 3 → 403", (await call(T.leader, "POST", `/api/members/${namId}/memberships`, { club_id: C3 })).status === 403);
  check("Thành viên tự rời CLB", (await call(T.hoa, "POST", `/api/me/memberships/${mHoa1}/leave`, {})).json.status === "left");

  // --- hồ sơ
  r = await call(T.hoa, "PUT", "/api/me/profile", { full_name: "Nguyễn Thị Hoa", dob: "2000-05-20", phone: "", school: "Đại học Bách khoa", level: "dai-hoc", province: "Hà Nội", interests: ["doc-sach", "nghien-cuu"], bio: "Xin chào", member_code: "HACK", user_id: namId });
  const hoaProfile = await db.collection("member_profiles").findOne({ member_code: /0001$/ });
  check("Thành viên tự sửa hồ sơ; không đổi được mã thành viên hay chủ hồ sơ", r.status === 200 && hoaProfile.school === "Đại học Bách khoa" && hoaProfile.member_code.startsWith("LUYT-") && String(hoaProfile.user_id) === hoaId, hoaProfile);
  check("Hồ sơ sai dữ liệu → mã lỗi", (await call(T.hoa, "PUT", "/api/me/profile", { full_name: "", dob: "x" })).json.code === "fullName");
  check("Sửa thông tin phụ huynh: thiếu đồng ý → lỗi; đủ thì ghi thời điểm đồng ý mới", (await call(T.hoa, "PUT", "/api/me/guardian", { full_name: "Lê Văn Bố", relationship: "Bố", phone: "0912345678" })).json.code === "guardianConsent" && (await call(T.hoa, "PUT", "/api/me/guardian", { full_name: "Lê Văn Bố", relationship: "Bố", phone: "0912345678", consent: true })).status === 200 && !!(await db.collection("guardians").findOne({ full_name: "Lê Văn Bố" })).consent_at);
  const avatar = (name, type, token) => { const fd = new FormData(); fd.append("file", new Blob([bytes(type)], { type }), name); return call(token, "POST", "/api/me/avatar", fd); };
  r = await avatar("a.png", "image/png", T.hoa);
  check("Tải ảnh đại diện → link riêng tư có hạn", r.status === 201 && r.json.avatar_url.startsWith("/files/docs/") && (await fetch(BASE + r.json.avatar_url)).status === 200, r);
  check("Ảnh đại diện không nhận PDF / HTML", (await avatar("a.pdf", "application/pdf", T.hoa)).status === 400 && (await avatar("a.html", "text/html", T.hoa)).status === 400);
  check("Đổi mật khẩu: sai mật khẩu cũ → 400", (await call(T.hoa, "POST", "/api/auth/change-password", { current: "sai", next: "matkhaumoi1" })).status === 400);
  r = await call(T.hoa, "POST", "/api/auth/change-password", { current: "matkhau123", next: "matkhaumoi1" });
  check("Đổi mật khẩu: phiên cũ hết hiệu lực, phiên mới dùng được", r.status === 200 && (await call(T.hoa, "GET", "/api/me")).status === 401 && (await call(r.json.token, "GET", "/api/me")).status === 200, r.status);
  T.hoa = r.json.token;

  // --- quản lý thành viên: tìm, lọc, khoá, xuất Excel
  r = await call(T.admin, "GET", "/api/members");
  check("Super Admin thấy mọi thành viên đã xác thực (không gồm người chưa xác thực email)", r.json.total === 2 && r.json.all === true, r.json.total);
  check("Tìm theo tên không dấu, email, trường, mã thành viên", (await call(T.admin, "GET", "/api/members?q=nguyen thi")).json.total === 1 && (await call(T.admin, "GET", "/api/members?q=nam@x")).json.total === 1 && (await call(T.admin, "GET", "/api/members?q=" + encodeURIComponent("Bách khoa"))).json.total === 1 && (await call(T.admin, "GET", "/api/members?q=LUYT-2")).json.total === 2 && (await call(T.admin, "GET", "/api/members?q=khong-co-ai")).json.total === 0);
  check("Lọc theo cấp học, CLB, trạng thái", (await call(T.admin, "GET", "/api/members?level=thcs")).json.items[0].email === "nam@x.vn" && (await call(T.admin, "GET", `/api/members?club=${C1}&status=active`)).json.items.map((i) => i.email).join() === "nam@x.vn" && (await call(T.admin, "GET", `/api/members?status=left`)).json.items[0].email === "hoa@x.vn" && (await call(T.admin, "GET", "/api/members?status=sai")).status === 400);
  check("Tìm kiếm có ký tự đặc biệt không gây lỗi", (await call(T.admin, "GET", "/api/members?q=" + encodeURIComponent("(.*"))).status === 200);
  check("Khoá tài khoản phải có lý do; khoá xong không đăng nhập được, phiên đang mở bị từ chối", (await call(T.board, "POST", `/api/members/${namId}/lock`, { locked: true })).status === 400 && (await call(T.board, "POST", `/api/members/${namId}/lock`, { locked: true, reason: "Theo yêu cầu phụ huynh" })).status === 200 && (await login("nam@x.vn")).status === 401 && (await call(T.nam, "GET", "/api/me")).status === 401);
  check("Mở khoá tài khoản", (await call(T.board, "POST", `/api/members/${namId}/lock`, { locked: false })).status === 200 && (await login("nam@x.vn")).status === 200);
  const adminId = (await call(T.admin, "GET", "/api/auth/me")).json.id;
  check("Không khoá được Super Admin, không tự khoá mình", (await call(T.board, "POST", `/api/members/${adminId}/lock`, { locked: true, reason: "x" })).status === 403 && (await call(T.admin, "POST", `/api/members/${adminId}/lock`, { locked: true, reason: "x" })).status === 400);

  const xlsx = async (token, qs) => {
    const res = await fetch(`${BASE}/api/members/export.xlsx${qs}`, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) return { status: res.status, rows: [] };
    const { default: ExcelJS } = await import("exceljs");
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await res.arrayBuffer());
    const rows = [];
    wb.worksheets[0].eachRow((row, i) => i > 1 && rows.push(row.values.slice(1)));
    return { status: res.status, rows, type: res.headers.get("content-type") };
  };
  r = await xlsx(T.admin, "");
  check("Xuất Excel: đủ thành viên, đúng cột", r.status === 200 && r.rows.length === 2 && r.type.includes("spreadsheetml") && r.rows.some((x) => x[1] === "Nguyễn Thị Hoa" && x[2] === "hoa@x.vn"), r.rows);
  r = await xlsx(T.admin, "?level=thcs");
  check("TC15 Xuất Excel đúng với bộ lọc đã chọn", r.rows.length === 1 && r.rows[0][2] === "nam@x.vn" && String(r.rows[0][8]).includes("Đang hoạt động"), r.rows);
  r = await xlsx(T.leader, "");
  check("Chủ nhiệm xuất Excel chỉ có thành viên CLB mình", r.rows.length === 2 && r.rows.every((x) => !String(x[8]).includes(clubList[2].name.vi)), r.rows.map((x) => x[8]));
  check("Thành viên xuất Excel → 403", (await xlsx(T.hoa, "")).status === 403);

  // --- dashboard, nhật ký
  r = await call(T.admin, "GET", "/api/admin/dashboard");
  check("Dashboard quản trị: tổng, mới, chờ duyệt, theo CLB", r.json.total_members === 2 && r.json.new_members === 2 && r.json.pending === 3 && r.json.by_club.find((c) => c.id === C1).active === 1 && r.json.by_club.length === clubList.length, r.json);
  r = await call(T.leader, "GET", "/api/admin/dashboard");
  check("Dashboard của chủ nhiệm chỉ gồm CLB mình", r.json.all === false && r.json.by_club.length === 1 && r.json.pending === 0, r.json);
  check("Thành viên xem dashboard quản trị → 403", (await call(T.hoa, "GET", "/api/admin/dashboard")).status === 403);
  r = await call(T.admin, "GET", "/api/admin/audit?limit=500");
  const actions = new Set(r.json.map((l) => l.action));
  check("Nhật ký ghi đăng nhập, duyệt, cấp quyền, khoá tài khoản, xuất dữ liệu", ["auth.login", "account.verify", "membership.approve", "membership.reject", "role.grant", "account.lock", "members.export", "auth.change-password"].every((a) => actions.has(a)), [...actions]);
  check("Lọc nhật ký theo loại", (await call(T.admin, "GET", "/api/admin/audit?action=role.")).json.every((l) => l.action.startsWith("role.")));
  const leaderRole = (await call(T.admin, "GET", "/api/roles")).json.items.find((i) => i.email === "leader@x.vn");
  check("Gỡ vai trò chủ nhiệm → mất quyền quản lý thành viên ngay", (await call(T.board, "DELETE", `/api/roles/${leaderRole.id}`)).status === 200 && (await call(T.leader, "GET", "/api/members")).status === 403);
  // --- giới hạn đăng nhập: chặt theo tài khoản, rộng theo mạng
  const ip = { "x-web-secret": "web-secret", "x-client-ip": "5.5.5.5" };
  const tries = [];
  for (let i = 0; i < 12; i++) tries.push((await call(null, "POST", "/api/auth/login", { email: "do-mat-khau@x.vn", password: "sai" }, ip)).status);
  check("Dò mật khẩu 1 tài khoản bị chặn sau 10 lần", tries.slice(0, 10).every((c) => c === 401) && tries[10] === 429, tries);
  const crowd = await Promise.all(Array.from({ length: 60 }, (_, i) => call(null, "POST", "/api/auth/login", { email: `nguoi-${i}@x.vn`, password: "x" }, ip)));
  check("60 người chung một mạng đăng nhập cùng lúc không bị chặn", crowd.every((c) => c.status === 401), crowd.filter((c) => c.status !== 401).length);
  }
} catch (e) {
  failed++;
  console.log(e, "\n", logs);
} finally {
  await cleanup();
}
console.log(failed ? `\n${failed} mục lỗi` : "\nTất cả đều đạt");
process.exit(failed ? 1 : 0);
