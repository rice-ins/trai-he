/** Chữ giao diện tiếng Việt. Thêm khoá mới ở đây trước — en.ts buộc phải có đủ các khoá này (kiểu Dictionary). */
export const vi = {
  brand: { name: "Light Up Your Talent Future", club: "Câu lạc bộ Thắp sáng Tài năng Trẻ", tagline: ["Khám phá đam mê.", "Phát triển tài năng.", "Kiến tạo giá trị."] },
  nav: {
    home: "Trang chủ",
    about: "Giới thiệu",
    clubs: "Các câu lạc bộ",
    activities: "Hoạt động & Dự án",
    events: "Sự kiện",
    library: "Thư viện mở",
    news: "Tin tức",
    partners: "Đối tác & Bảo trợ",
    contact: "Liên hệ",
    login: "Đăng nhập",
    register: "Đăng ký",
    openMenu: "Mở menu",
    closeMenu: "Đóng menu",
    language: "Ngôn ngữ",
  },
  home: {
    joinNow: "Tham gia ngay",
    exploreClubs: "Xem các câu lạc bộ",
    intro: "Nền tảng để học sinh, sinh viên tham gia câu lạc bộ, làm dự án thật và xây dựng hồ sơ năng lực của riêng mình.",
    clubsTitle: "Sáu câu lạc bộ",
    clubsLead: "Chọn một hoặc nhiều câu lạc bộ phù hợp với đam mê của bạn. Thành viên được tham gia miễn phí.",
    recruiting: "Đang tuyển thành viên",
    paused: "Tạm dừng",
    noClubs: "Danh sách câu lạc bộ đang được cập nhật.",
  },
  sponsor: { label: "Đơn vị bảo trợ", name: "Viện Nghiên cứu Đổi mới Sáng tạo và Kiểm định Chất lượng (RIVA)" },
  footer: { rights: "Bảo lưu mọi quyền." },
  notFound: { title: "Không tìm thấy trang", back: "Về trang chủ" },
};

export type Dictionary = typeof vi;
