import type { PublicEventDetail } from "@/lib/events";

/**
 * Sự kiện CÓ THẬT, chép theo áp phích "Thông báo tuyển tình nguyện viên" (không phải nội dung minh hoạ).
 * Áp phích không ghi địa điểm, hạn đăng ký và số lượng cần tuyển nên để trống, không tự điền.
 */
export const VOLUNTEER_CALL: PublicEventDetail = {
  event_code: "TNV-SEAMO-ASMO-2026",
  name: { vi: "Tuyển tình nguyện viên Lễ trao giải SEAMO và ASMO 2026", en: "Volunteers wanted: SEAMO and ASMO 2026 award ceremonies" },
  type: "volunteer",
  club: { name: { vi: "Câu lạc bộ Thắp sáng Tài năng Trẻ", en: "Light Up Your Talent Club" }, slug: "" },
  starts_at: "2027-01-10T07:00:00+07:00",
  ends_at: "2027-01-31T18:00:00+07:00",
  sessions: [
    { name: { vi: "Lễ trao giải SEAMO 2026", en: "SEAMO 2026 award ceremony" }, starts_at: "2027-01-10T07:00:00+07:00", ends_at: "2027-01-10T12:00:00+07:00" },
    { name: { vi: "Lễ trao giải ASMO 2026, ngày 1", en: "ASMO 2026 award ceremony, day 1" }, starts_at: "2027-01-30T07:00:00+07:00", ends_at: "2027-01-30T18:00:00+07:00" },
    { name: { vi: "Lễ trao giải ASMO 2026, ngày 2", en: "ASMO 2026 award ceremony, day 2" }, starts_at: "2027-01-31T07:00:00+07:00", ends_at: "2027-01-31T18:00:00+07:00" },
  ],
  register_deadline: null,
  format: "offline",
  location: "",
  audience: "public",
  needs_approval: false,
  // ảnh có chữ nên mỗi ngôn ngữ một bản; sửa chữ ở scripts/ap-phich/noi-dung.mjs
  banner: { vi: "/su-kien/tnv-seamo-asmo-2026-banner-vi.webp", en: "/su-kien/tnv-seamo-asmo-2026-banner-en.webp" },
  poster: { vi: "/su-kien/tnv-seamo-asmo-2026-vi.webp", en: "/su-kien/tnv-seamo-asmo-2026-en.webp" },
  status: "approved",
  capacity: 0,
  left: null,
  block: "",
  featured: true,
  register_url: "https://forms.gle/MXxPe7MrjYoKHbnk7",
  contact: { name: { vi: "Cô Lê Thảo Anh", en: "Ms Le Thao Anh" }, phone: "0983 121 003" },
  summary: "",
  content: {
    vi: `Ban Tổ chức các kỳ thi quốc tế tuyển tình nguyện viên hỗ trợ tổ chức hai lễ trao giải:
• Lễ trao giải Olympic Toán học quốc tế SEAMO 2026: 07h00 – 12h00, ngày 10/01/2027
• Lễ trao giải Olympic quốc tế Khoa học, Toán và Tiếng Anh ASMO 2026: 07h00 – 18h00 hằng ngày, 30 – 31/01/2027

Đối tượng tham gia
Học sinh, sinh viên và cá nhân năng động, nhiệt tình, trách nhiệm, chủ động trong công việc.

Nội dung công việc
• Đón tiếp, hướng dẫn thí sinh và phụ huynh
• Sắp xếp, bố trí khu vực sự kiện
• Phối hợp điều phối hoạt động theo phân công
• Hỗ trợ các công việc tổ chức sự kiện chuyên nghiệp

Quyền lợi tình nguyện viên
• Trải nghiệm sự kiện giáo dục quy mô quốc tế
• Giao lưu, tích lũy kinh nghiệm điều phối sự kiện
• Cấp Giấy chứng nhận (Certificate) tham gia hoạt động

Lưu ý: tình nguyện viên dưới 18 tuổi cần có sự đồng ý của phụ huynh hoặc người giám hộ.`,
    en: `The organising committee for international competitions is looking for volunteers to help run two award ceremonies:
• SEAMO 2026, international mathematics olympiad: 07:00 – 12:00, 10 January 2027
• ASMO 2026, international science, maths and English olympiad: 07:00 – 18:00 daily, 30 – 31 January 2027

Who can join
School and university students, and anyone who is energetic, enthusiastic, responsible and proactive.

What you will do
• Welcome and guide contestants and parents
• Set up and arrange the event area
• Help coordinate activities as assigned
• Support other professional event work

What you gain
• Experience of an international-scale education event
• New connections and event coordination experience
• A certificate of participation

Please note: volunteers under 18 need the consent of a parent or guardian.`,
  },
};
