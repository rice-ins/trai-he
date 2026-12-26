// npm run test -w api — chạy API thật trên 1 MongoDB tạm (trong bộ nhớ), thử các luồng và phân quyền, rồi xoá.
// Không cần cài MongoDB, không đụng tới database thật. Lỗi → thoát mã 1.
import { spawn, spawnSync } from "node:child_process";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { MongoMemoryServer } from "mongodb-memory-server";

const PORT = 4111;
const BASE = `http://127.0.0.1:${PORT}`;
const APP = "http://localhost:3000";
const ADMIN = { email: "admin@x.vn", password: "matkhau123" };

const mongod = await MongoMemoryServer.create();
const MONGODB_URI = mongod.getUri("clb_test");
const env = { ...process.env, MONGODB_URI, API_PORT: String(PORT), JWT_SECRET: "test-secret", APP_URL: APP, WEB_SECRET: "web-secret", TRUST_PROXY: "0", SMTP_HOST: "", RESEND_API_KEY: "", BREVO_API_KEY: "", R2_BUCKET: "" };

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
const mk = async (email, extra = {}) => (await db.collection("users").insertOne({ email, password_hash: hash, password_changed_at: null, account_status: "active", created_at: new Date(), ...extra })).insertedId;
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
    fd.append("file", new Blob(["x"], { type }), name);
    return call(token, "POST", "/api/sites/clb/media", fd);
  };
  r = await upload("anh.png", "image/png");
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

  // tự đặt x-forwarded-for / x-client-ip (không có khoá) không né được giới hạn 5 lần / phút
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await form(good, { "x-forwarded-for": `9.9.9.${i}`, "x-client-ip": `8.8.8.${i}` })).status);
  check("Giả IP không né được giới hạn tần suất", codes.slice(0, 5).every((c) => c === 201) && codes[5] === 429 && codes[6] === 429, codes);

  r = await call(T.board, "GET", "/api/sites/clb/submissions?form=contact&limit=50");
  check("Quản trị xem danh sách liên hệ", r.status === 200 && r.json.length === subs.length + 5, r.json.length);
  r = await call(T.board, "PATCH", `/api/sites/clb/submissions/${r.json[0].id}`, { status: "da-lien-he" });
  check("Đổi trạng thái liên hệ", r.json.status === "da-lien-he", r);
  check("Tài khoản thường xem liên hệ → 404", (await call(T.member, "GET", "/api/sites/clb/submissions")).status === 404);
} catch (e) {
  failed++;
  console.log(e, "\n", logs);
} finally {
  await cleanup();
}
console.log(failed ? `\n${failed} mục lỗi` : "\nTất cả đều đạt");
process.exit(failed ? 1 : 0);
