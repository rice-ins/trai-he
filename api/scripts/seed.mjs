/**
 * Khởi tạo dữ liệu lần đầu (chạy lại nhiều lần không sao, không tạo trùng):
 *   npm run seed -- <email> <mật-khẩu>
 *   WEB_URL=http://localhost:3000 npm run seed -- <email> <mật-khẩu>
 * - Tạo site "clb" (nội dung website)
 * - Tạo tài khoản Super Admin (hoặc đặt lại mật khẩu nếu đã có)
 * - Tạo 6 CLB khởi tạo CLUB01–CLUB06 (SRS 1.3) nếu chưa có
 * - Có WEB_URL → đặt địa chỉ web (CORS) và link cập nhật <WEB_URL>/api/revalidate
 * - In khoá revalidate_secret để dán vào biến REVALIDATE_SECRET của web
 */
import crypto from "node:crypto";
import { createRequire } from "node:module";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const { INITIAL_CLUBS } = createRequire(import.meta.url)("@clb/shared/domain/roles");

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error("Cách dùng: npm run seed -- <email> <mật-khẩu ≥ 8 ký tự>");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error("Thiếu MONGODB_URI trong api/.env.local");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const now = new Date();
const web = (process.env.WEB_URL ?? "http://localhost:3000").replace(/\/$/, "");

await db.collection("sites").updateOne(
  { slug: "clb" },
  {
    $setOnInsert: {
      slug: "clb",
      name: "Light Up Your Talent Future",
      blueprint: "clb",
      site_url: web,
      revalidate_url: `${web}/api/revalidate`,
      revalidate_secret: crypto.randomBytes(32).toString("hex"),
      created_at: now,
    },
  },
  { upsert: true },
);
if (process.env.WEB_URL) {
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
console.log(`\nKhoá REVALIDATE_SECRET cho web (web/.env.local):\n  ${site.revalidate_secret}`);
await mongoose.disconnect();
