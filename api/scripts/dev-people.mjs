// node scripts/dev-people.mjs — tạo vài tài khoản mẫu trong DB trên MÁY (npm run dev:db) để thử các vai trò.
// Chỉ chạy với MongoDB ở 127.0.0.1 / localhost; không dùng cho dữ liệu thật. Mật khẩu chung: matkhau123
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const uri = process.env.MONGODB_URI ?? "";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(uri)) throw new Error("Chỉ chạy với MongoDB trên máy (MONGODB_URI=mongodb://127.0.0.1…)");
await mongoose.connect(uri);
const db = mongoose.connection.db;
const hash = await bcrypt.hash("matkhau123", 10);
const club = await db.collection("clubs").findOne({ club_code: "CLUB02" });
const library = await db.collection("clubs").findOneAndUpdate({ club_code: "CLUB03" }, { $set: { manages_library: true } }, { returnDocument: "after" });
const now = new Date();

async function person(email, name, code, { member, roles = [] }) {
  await db.collection("users").updateOne({ email }, { $setOnInsert: { email, password_hash: hash, password_changed_at: null, account_status: "active", email_verified_at: now, created_at: now } }, { upsert: true });
  const u = await db.collection("users").findOne({ email });
  await db.collection("member_profiles").updateOne({ user_id: u._id }, { $setOnInsert: { user_id: u._id, member_code: code, full_name: name, name_key: name.toLowerCase(), dob: "2009-05-20", school: "THPT Mẫu", level: "thpt", province: "Hà Nội", interests: [], locale: "vi", created_at: now, updated_at: now } }, { upsert: true });
  if (member) {
    await db.collection("club_memberships").updateOne({ user_id: u._id, club_id: club._id }, { $setOnInsert: { status: "active", requested_at: now, created_at: now, updated_at: now } }, { upsert: true });
    roles.push(["member", "club", club._id]);
  }
  for (const [role, scope, scope_id] of roles) await db.collection("role_assignments").updateOne({ user_id: u._id, role, scope_id }, { $setOnInsert: { scope, granted_by: null, created_at: now } }, { upsert: true });
  console.log(`${email} — ${name}`);
}
await person("chunhiem@clb.local", "Phạm Thu Hà", "LUYT-MAU-0001", { member: true, roles: [["club_leader", "club", club._id]] });
await person("truongduan@clb.local", "Đỗ Quang Minh", "LUYT-MAU-0002", { member: true });
await person("thanhvien@clb.local", "Vũ Ngọc Anh", "LUYT-MAU-0003", { member: true });
await person("riva@clb.local", "Đại diện RIVA", "LUYT-MAU-0004", { member: false, roles: [["riva_rep", "global", null]] });
await person("thuvien@clb.local", "Bùi Thanh Tâm", "LUYT-MAU-0005", { member: false, roles: [["club_leader", "club", library._id]] });
await mongoose.disconnect();
console.log(`Đã tạo trong ${club.name.vi}. Mật khẩu: matkhau123`);
