import { f } from "./builders";
import type { Blueprint } from "./types";

/**
 * Nội dung website CLB "Light Up Your Talent Future" (SRS 3.1, 3.10).
 * Mọi chữ hiển thị công khai là song ngữ (f.i18n → { vi, en }).
 * CLB, dự án, sự kiện, thư viện KHÔNG nằm ở đây: đó là dữ liệu nghiệp vụ có bảng riêng.
 */

const link = (label: string) => f.object(label, { label: f.i18n("Chữ hiển thị", { required: true }), href: f.text("Đường dẫn", { required: true, description: "vd /cau-lac-bo hoặc https://…" }) });

export const NEWS_KINDS = [
  { value: "tin-hoat-dong", label: "Tin hoạt động" },
  { value: "thong-bao", label: "Thông báo" },
  { value: "cau-chuyen", label: "Câu chuyện thành viên" },
];

export const PARTNER_KINDS = [
  { value: "truong-hoc", label: "Nhà trường" },
  { value: "to-chuc", label: "Tổ chức xã hội" },
  { value: "doanh-nghiep", label: "Doanh nghiệp" },
  { value: "chuyen-gia", label: "Chuyên gia" },
];

export const REPORT_KINDS = [
  { value: "noi-dung", label: "Nội dung không phù hợp" },
  { value: "du-lieu", label: "Yêu cầu về dữ liệu cá nhân (xem, sửa, xoá)" },
  { value: "su-co", label: "Sự cố, khiếu nại" },
];

export const clb: Blueprint = {
  name: "clb",
  singletons: {
    site: {
      label: "Thông tin chung",
      fields: {
        name: f.i18n("Tên câu lạc bộ", { required: true }),
        tagline: f.i18n("Thông điệp", { description: "vd Khám phá đam mê. Phát triển tài năng. Kiến tạo giá trị." }),
        logo: f.image("Logo"),
        email: f.text("Email liên hệ"),
        phone: f.text("Số điện thoại"),
        address: f.i18n("Địa chỉ"),
        socials: f.list("Mạng xã hội", f.object("Kênh", { name: f.text("Tên kênh", { required: true }), url: f.url("Link", { required: true }) }), { itemLabel: "name" }),
        menu: f.list("Menu chính", link("Mục menu"), { description: "Thứ tự ở đây là thứ tự trên thanh menu" }),
        footerNote: f.i18n("Dòng cuối trang", { multiline: true }),
        policyLinks: f.list("Link chính sách (cuối trang)", link("Link")),
      },
    },
    home: {
      label: "Trang chủ",
      fields: {
        banners: f.list(
          "Banner",
          f.object("Banner", {
            title: f.i18n("Tiêu đề", { required: true }),
            subtitle: f.i18n("Mô tả", { multiline: true }),
            image: f.image("Ảnh nền"),
            cta: link("Nút bấm"),
          }),
        ),
        intro: f.object("Giới thiệu câu lạc bộ", {
          title: f.i18n("Tiêu đề", { required: true }),
          body: f.i18n("Nội dung", { multiline: true }),
          image: f.image("Ảnh"),
        }),
        portfolioImage: f.image("Ảnh khối “Hồ sơ năng lực”"),
        stats: f.list("Con số nổi bật", f.object("Con số", { value: f.number("Giá trị"), suffix: f.text("Hậu tố", { description: "vd +" }), label: f.i18n("Nhãn", { required: true }) })),
        stories: f.list(
          "Câu chuyện thành viên",
          f.object("Câu chuyện", {
            name: f.text("Tên hiển thị", { required: true, description: "Không ghi thông tin riêng tư của học sinh" }),
            club: f.i18n("CLB / vai trò"),
            quote: f.i18n("Chia sẻ", { multiline: true, required: true }),
            photo: f.image("Ảnh", "Chỉ dùng ảnh đã được phép sử dụng"),
          }),
        ),
        joinCta: f.object("Lời kêu gọi tham gia", { title: f.i18n("Tiêu đề"), body: f.i18n("Mô tả", { multiline: true }) }),
      },
    },
    about: {
      label: "Giới thiệu",
      fields: {
        mission: f.i18n("Sứ mệnh", { multiline: true }),
        vision: f.i18n("Tầm nhìn", { multiline: true }),
        values: f.list("Giá trị cốt lõi", f.object("Giá trị", { title: f.i18n("Tên", { required: true }), body: f.i18n("Mô tả", { multiline: true }) })),
        structure: f.list(
          "Cơ cấu tổ chức",
          f.object("Cấp", { title: f.i18n("Tên cấp", { required: true }), body: f.i18n("Thành phần", { multiline: true }) }),
          { description: "Từ trên xuống: Viện RIVA → Ban cố vấn → Ban điều hành → các CLB → thành viên" },
        ),
      },
    },
    sponsor: {
      label: "Đơn vị bảo trợ (RIVA)",
      fields: {
        name: f.i18n("Tên chính thức", { required: true }),
        logo: f.image("Logo", "Chỉ dùng logo theo quy chuẩn RIVA cho phép"),
        intro: f.i18n("Giới thiệu", { multiline: true }),
        role: f.i18n("Vai trò bảo trợ", { multiline: true, description: "Nêu rõ phạm vi: bảo trợ, định hướng, giám sát chất lượng" }),
        website: f.url("Website RIVA"),
      },
    },
    policy: {
      label: "Chính sách quyền riêng tư",
      fields: {
        updated: f.date("Ngày cập nhật"),
        body: f.i18n("Nội dung", { multiline: true, required: true, description: "Viết bằng Markdown. Nên được người có chuyên môn pháp lý duyệt trước khi vận hành chính thức" }),
      },
    },
  },
  collections: {
    news: {
      label: "Tin tức",
      titleField: "title",
      columns: ["kind", "date"],
      fields: {
        title: f.i18n("Tiêu đề", { required: true }),
        kind: f.select("Loại", NEWS_KINDS),
        date: f.date("Ngày đăng", true),
        cover: f.image("Ảnh bìa"),
        summary: f.i18n("Tóm tắt", { multiline: true }),
        body: f.i18n("Nội dung", { multiline: true, description: "Viết bằng Markdown" }),
      },
    },
    partners: {
      label: "Đối tác",
      titleField: "name",
      columns: ["kind"],
      fields: {
        name: f.i18n("Tên đối tác", { required: true }),
        kind: f.select("Loại", PARTNER_KINDS),
        logo: f.image("Logo"),
        description: f.i18n("Giới thiệu", { multiline: true }),
        website: f.url("Website"),
      },
    },
  },
  forms: {
    contact: {
      label: "Liên hệ",
      fields: {
        fullName: f.text("Họ và tên", { required: true }),
        email: f.text("Email", { required: true, pattern: { regex: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message: "Email không hợp lệ" } }),
        phone: f.text("Số điện thoại"),
        subject: f.text("Chủ đề"),
        message: f.text("Nội dung", { multiline: true, required: true }),
      },
    },
    /** Báo cáo nội dung không phù hợp, sự cố, khiếu nại, yêu cầu về dữ liệu cá nhân (SRS phần 7). Email không bắt buộc để ai cũng dám báo */
    report: {
      label: "Báo cáo & yêu cầu dữ liệu",
      fields: {
        kind: f.select("Loại", REPORT_KINDS),
        page: f.text("Trang liên quan"),
        email: f.text("Email", { pattern: { regex: "^$|^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message: "Email không hợp lệ" } }),
        message: f.text("Nội dung", { multiline: true, required: true }),
      },
    },
  },
  nav: [
    { label: "Trang", items: ["home", "about", "sponsor"] },
    { label: "Nội dung", items: ["news", "partners"] },
    { label: "Cấu hình", items: ["site", "policy"] },
  ],
};
