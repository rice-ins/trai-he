import { f } from "./builders";
import { PORTFOLIO_CATEGORIES, PORTFOLIO_CATEGORY_LABELS } from "../domain/portfolio";
import type { Fields } from "./types";

/**
 * Thông tin 1 CLB (SRS 3.3) — một chỗ khai báo cho cả form trong trang quản trị và kiểm tra dữ liệu ở API.
 * Chủ nhiệm, phó chủ nhiệm, cố vấn là vai trò gán cho tài khoản (role_assignments), không nhập ở đây.
 */
export const CLUB_STATUS_OPTIONS = [
  { value: "active", label: "Đang hoạt động" },
  { value: "paused", label: "Tạm dừng" },
  { value: "archived", label: "Ngừng hoạt động (ẩn khỏi trang web)" },
];

export const CLUB_FIELDS: Fields = {
  club_code: f.text("Mã CLB", { required: true, pattern: { regex: "^[A-Z0-9]{3,12}$", message: "Mã CLB: 3–12 ký tự chữ in hoa hoặc số, vd CLUB07" } }),
  slug: f.text("Mã trong đường dẫn", { required: true, pattern: { regex: "^[a-z0-9-]+$", message: "Mã trong đường dẫn: chỉ gồm chữ thường không dấu, số và dấu gạch ngang" }, description: "vd nghien-cuu-khoa-hoc → /cau-lac-bo/nghien-cuu-khoa-hoc" }),
  name: f.i18n("Tên câu lạc bộ", { required: true }),
  logo: f.image("Logo / ảnh đại diện"),
  cover: f.image("Ảnh bìa", "Ảnh ngang, hiện ở thẻ câu lạc bộ và đầu trang. Chỉ dùng ảnh đã được phép sử dụng"),
  summary: f.i18n("Mô tả ngắn", { multiline: true, description: "1–2 câu, hiện trên thẻ CLB" }),
  description: f.i18n("Giới thiệu chi tiết", { multiline: true }),
  goals: f.i18n("Mục tiêu hoạt động", { multiline: true, description: "Mỗi dòng 1 ý" }),
  audience: f.i18n("Đối tượng tham gia", { multiline: true }),
  location: f.i18n("Địa điểm sinh hoạt"),
  schedule: f.i18n("Lịch sinh hoạt", { multiline: true }),
  requirements: f.i18n("Điều kiện tham gia", { multiline: true, description: "Mỗi dòng 1 ý" }),
  benefits: f.i18n("Quyền lợi thành viên", { multiline: true, description: "Mỗi dòng 1 ý" }),
  status: f.select("Trạng thái hoạt động", CLUB_STATUS_OPTIONS, "active"),
  recruiting: f.checkbox("Đang mở đợt tuyển thành viên", { defaultValue: true }),
  portfolio_category: f.select("Nhóm hồ sơ năng lực", PORTFOLIO_CATEGORIES.map((c) => ({ value: c, label: PORTFOLIO_CATEGORY_LABELS[c].vi })), "events"),
  manages_library: f.checkbox("Phụ trách Thư viện mở", { description: "Ban chủ nhiệm CLB này được quản lý sách, tài liệu, mượn trả và duyệt đánh giá trong Thư viện mở" }),
  sort: f.number("Thứ tự hiển thị", { min: 0 }),
};
