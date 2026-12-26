/**
 * Khởi tạo dữ liệu lần đầu (chạy lại nhiều lần không sao, không tạo trùng):
 *   npm run seed -- <email> <mật-khẩu>
 *   WEB_URL=http://localhost:3000 npm run seed -- <email> <mật-khẩu>
 * - Tạo site "clb" (nội dung website)
 * - Tạo tài khoản Super Admin (hoặc đặt lại mật khẩu nếu đã có)
 * - Tạo 6 CLB khởi tạo CLUB01–CLUB06 (SRS 1.3) nếu chưa có
 * - Có WEB_URL → đặt địa chỉ web (CORS) và link cập nhật <WEB_URL>/api/revalidate
 * - Ghi nội dung ban đầu (scripts/sample-content.mjs) vào các mục CHƯA có nội dung — không ghi đè thứ đã sửa
 * - "--first-run" (Render gọi mỗi lần khởi động): lấy ADMIN_EMAIL, ADMIN_PASSWORD, APP_URL từ biến môi trường;
 *   đã có Super Admin thì không làm gì, nên không bao giờ đặt lại mật khẩu
 * - Có biến REVALIDATE_SECRET → dùng làm khoá của site khi tạo mới, thay vì sinh ngẫu nhiên
 * - In khoá revalidate_secret để dán vào biến REVALIDATE_SECRET của web
 */
import crypto from "node:crypto";
import { createRequire } from "node:module";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { SAMPLE_CLUBS, SAMPLE_ENTRIES } from "./sample-content.mjs";

const { INITIAL_CLUBS } = createRequire(import.meta.url)("@clb/shared/domain/roles");

const firstRun = process.argv[2] === "--first-run";
const [email, password] = firstRun ? [process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD] : process.argv.slice(2);
if (firstRun && !email) {
  console.log("Chưa đặt ADMIN_EMAIL: bỏ qua bước tạo dữ liệu đầu");
  process.exit(0);
}
if (!email || !password || password.length < 8) {
  console.error(firstRun ? "ADMIN_PASSWORD phải có ít nhất 8 ký tự" : "Cách dùng: npm run seed -- <email> <mật-khẩu ≥ 8 ký tự>");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error("Thiếu MONGODB_URI trong api/.env.local");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
if (firstRun && (await db.collection("role_assignments").findOne({ role: "super_admin" }))) {
  console.log("Đã có Super Admin: bỏ qua bước tạo dữ liệu đầu");
  await mongoose.disconnect();
  process.exit(0);
}
const now = new Date();
const webUrl = process.env.WEB_URL || (firstRun ? process.env.APP_URL : "");
const web = (webUrl || "http://localhost:3000").replace(/\/$/, "");

await db.collection("sites").updateOne(
  { slug: "clb" },
  {
    $setOnInsert: {
      slug: "clb",
      name: "Light Up Your Talent Future",
      blueprint: "clb",
      site_url: web,
      revalidate_url: `${web}/api/revalidate`,
      revalidate_secret: process.env.REVALIDATE_SECRET || crypto.randomBytes(32).toString("hex"),
      created_at: now,
    },
  },
  { upsert: true },
);
if (webUrl) {
  await db.collection("sites").updateOne({ slug: "clb" }, { $set: { site_url: web, revalidate_url: `${web}/api/revalidate` } });
  console.log(`✔ Site clb trỏ tới ${web}`);
}

const user = await db.collection("users").findOneAndUpdate(
  { email: email.trim().toLowerCase() },
  {
    $set: { password_hash: await bcrypt.hash(password, 10), password_changed_at: now, account_status: "active" },
    $setOnInsert: { email_verified_at: now, created_at: now },
  },
  { upsert: true, returnDocument: "after" },
);
await db.collection("role_assignments").updateOne(
  { user_id: user._id, role: "super_admin", scope_id: null },
  { $setOnInsert: { scope: "global", granted_by: null, created_at: now } },
  { upsert: true },
);
console.log(`✔ Tài khoản ${user.email}: Super Admin`);

const blank = { vi: "", en: "" };
let created = 0;
for (const [i, c] of INITIAL_CLUBS.entries()) {
  const r = await db.collection("clubs").updateOne(
    { club_code: c.club_code },
    {
      $setOnInsert: {
        club_code: c.club_code,
        slug: c.slug,
        name: { vi: c.name_vi, en: c.name_en },
        logo: "",
        summary: blank, description: blank, goals: blank, audience: blank, location: blank, schedule: blank, requirements: blank, benefits: blank,
        status: "active",
        recruiting: true,
        // dự án hoàn thành của CLB vào nhóm nào trong hồ sơ năng lực
        portfolio_category: { CLUB01: "research", CLUB02: "arts", CLUB04: "community", CLUB05: "leadership", CLUB06: "innovation" }[c.club_code] ?? "events",
        manages_library: c.club_code === "CLUB03",
        sort: i,
        created_at: now,
        updated_at: now,
      },
    },
    { upsert: true },
  );
  created += r.upsertedCount;
}
console.log(`✔ Câu lạc bộ: tạo mới ${created}, đã có ${INITIAL_CLUBS.length - created}`);

const site = await db.collection("sites").findOne({ slug: "clb" });

// nội dung ban đầu: chỉ thêm mục chưa có, chỉ điền mô tả CLB còn trống
let entries = 0;
for (const [collection, data] of Object.entries(SAMPLE_ENTRIES)) {
  const r = await db.collection("entries").updateOne(
    { site_id: site._id, collection, slug: "_" },
    { $setOnInsert: { data, sort: 0, published: true, updated_at: now, updated_by: null } },
    { upsert: true },
  );
  entries += r.upsertedCount;
}
let filled = 0;
for (const [club_code, text] of Object.entries(SAMPLE_CLUBS)) {
  const r = await db.collection("clubs").updateOne({ club_code, "summary.vi": "", "goals.vi": "" }, { $set: { ...text, updated_at: now } });
  filled += r.modifiedCount;
}
console.log(`✔ Nội dung ban đầu: thêm ${entries} mục trang, điền mô tả ${filled} CLB`);
// trên Render log được lưu lại: không in khoá, xem ở trang Environment
if (!firstRun) console.log(`\nKhoá REVALIDATE_SECRET cho web (web/.env.local):\n  ${site.revalidate_secret}`);
await mongoose.disconnect();
