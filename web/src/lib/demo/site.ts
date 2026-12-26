import { CLUBS } from "./clubs";

const i = (vi: string, en: string) => ({ vi, en });
const img = (n: string) => `/demo/${n}.webp`;

/** Nội dung các trang tĩnh, đối tác, cố vấn của bản xem thử. Tên người và tổ chức đối tác là ví dụ, không phải đơn vị có thật */
export const ACTIVITY = {
  singletons: {
    site: { name: i("Light Up Your Talent Future", "Light Up Your Talent Future"), tagline: i("Khám phá đam mê. Phát triển tài năng. Kiến tạo giá trị.", "Discover Your Passion. Develop Your Talent. Create Your Impact.") },
    home: {
      banners: [{ title: i("", ""), subtitle: i("Sáu câu lạc bộ, dự án thật, cố vấn đồng hành. Mỗi hoạt động bạn làm đều trở thành một dòng trong hồ sơ năng lực.", "Six clubs, real projects and advisors beside you. Everything you do becomes a line in your portfolio."), image: img("hero"), cta: { label: i("Tham gia ngay", "Join now"), href: "/dang-ky" } }],
      intro: {
        title: i("Nơi đam mê gặp việc thật", "Where passion meets real work"),
        body: i("Câu lạc bộ Thắp sáng Tài năng Trẻ dành cho học sinh, sinh viên muốn làm nhiều hơn những gì có trong sách giáo khoa.\n\nBạn chọn lĩnh vực mình thích, vào một nhóm, nhận phần việc của mình và đi tới cùng. Có người hướng dẫn khi bạn bí, và có người ghi nhận khi bạn làm xong.", "The Young Talent Club is for students who want to do more than what is in the textbook.\n\nChoose a field you love, join a team, take on your part and see it through. Someone is there when you are stuck, and someone recognises the work when it is done."),
        image: img("intro"),
      },
      portfolioImage: img("portfolio"),
      stats: [
        { value: 6, suffix: "", label: i("Câu lạc bộ theo lĩnh vực", "Clubs by field") },
        { value: 8, suffix: "", label: i("Nhóm trong hồ sơ năng lực", "Portfolio categories") },
        { value: 2, suffix: "", label: i("Ngôn ngữ Việt – Anh", "Languages") },
        { value: 0, suffix: "đ", label: i("Phí thành viên", "Membership fee") },
      ],
      stories: [
        { name: "Minh Anh", club: i("Nhân vật minh hoạ · CLB Nghệ thuật", "Illustrative · Arts Club"), quote: i("Mình từng giấu hết tranh dưới gầm giường. Giờ có một bức treo ở lối vào triển lãm, và mình là người viết chú thích cho nó.", "I used to hide my drawings under the bed. Now one hangs by the entrance and I wrote its caption."), photo: "" },
        { name: "Gia Huy", club: i("Nhân vật minh hoạ · CLB Nghiên cứu", "Illustrative · Research Club"), quote: i("Kết quả ngược hẳn với điều nhóm đoán. Cố vấn bảo đó là phần hay nhất, và chúng mình làm poster về chính chỗ sai đó.", "The results were the opposite of our guess. Our advisor said that was the best part."), photo: "" },
        { name: "Khánh Linh", club: i("Nhân vật minh hoạ · CLB Tình nguyện", "Illustrative · Volunteer Club"), quote: i("Trồng cây chỉ mất một buổi sáng. Quay lại tưới mười hai tuần liền mới là phần khiến mình thấy tự hào.", "Planting took one morning. Coming back to water for twelve weeks is what I am proud of."), photo: "" },
      ],
      joinCta: { title: i("Sẵn sàng thắp sáng tài năng của bạn?", "Ready to light up your talent?"), body: i("Tạo tài khoản, chọn câu lạc bộ và gặp nhóm của bạn trong buổi sinh hoạt gần nhất.", "Create an account, choose a club and meet your team at the next session.") },
    },
    about: {
      mission: i("Tạo môi trường để học sinh, sinh viên khám phá đam mê, phát triển tài năng và tạo ra giá trị cho cộng đồng thông qua hoạt động câu lạc bộ, dự án và sự kiện.", "To give students a place to discover their passion, develop their talent and create value for the community through clubs, projects and events."),
      vision: i("Trở thành nền tảng quản lý hoạt động và phát triển năng lực thanh thiếu niên, kết nối nhà trường, chuyên gia, tổ chức xã hội và đối tác.", "To become a platform for youth activities and talent development that connects schools, experts, social organisations and partners."),
      values: [
        { title: i("Khám phá đam mê", "Discover your passion"), body: i("Thử sức ở nhiều lĩnh vực để tìm ra điều mình thật sự yêu thích.", "Try different fields to find what you truly love.") },
        { title: i("Phát triển tài năng", "Develop your talent"), body: i("Rèn luyện qua dự án thật, có cố vấn chuyên môn đồng hành.", "Grow through real projects with expert advisors alongside you.") },
        { title: i("Kiến tạo giá trị", "Create your impact"), body: i("Mỗi dự án hướng tới một kết quả có ích cho cộng đồng.", "Every project aims for a result that benefits the community.") },
      ],
      structure: [
        { title: i("Viện RIVA", "RIVA Institute"), body: i("Đơn vị bảo trợ\nĐịnh hướng\nGiám sát chất lượng", "Sponsor\nDirection\nQuality oversight") },
        { title: i("Ban cố vấn", "Advisory Board"), body: i("Chuyên gia\nNhà khoa học\nGiảng viên", "Experts\nScientists\nLecturers") },
        { title: i("Ban điều hành câu lạc bộ", "Executive Board"), body: i("Chủ nhiệm\nPhó Chủ nhiệm\nThư ký\nĐiều phối viên", "Leader\nVice Leader\nSecretary\nCoordinator") },
        { title: i("Các câu lạc bộ trực thuộc", "Member clubs"), body: { vi: CLUBS.map((c) => c.name.vi.replace(/^CLB /, "")).join("\n"), en: CLUBS.map((c) => c.name.en).join("\n") } },
        { title: i("Thành viên", "Members"), body: i("Học sinh\nSinh viên", "School students\nUniversity students") },
      ],
    },
    sponsor: {
      logo: "/demo/riva-mark.png",
      name: i("Viện Nghiên cứu Đổi mới Sáng tạo và Kiểm định Chất lượng (RIVA)", "Research Institute for Innovation and Quality Accreditation (RIVA)"),
      role: i("RIVA là đơn vị bảo trợ của câu lạc bộ: định hướng, cố vấn chuyên môn và giám sát chất lượng đối với các hoạt động thuộc phạm vi bảo trợ. Các hoạt động khác do Ban điều hành và từng câu lạc bộ tổ chức và chịu trách nhiệm.", "RIVA is the club's sponsor: it provides direction, expert advice and quality oversight for activities within the scope of its sponsorship. Other activities are organised by, and are the responsibility of, the Executive Board and each club."),
    },
    policy: { updated: "", body: i("Nội dung chính sách sẽ hiện ở đây khi hệ thống chạy chính thức.", "The policy will appear here once the system goes live.") },
  },
  partners: [
    { slug: "truong-mau-a", name: i("Trường THPT Mẫu A", "Sample High School A"), kind: "truong-hoc", description: i("Ví dụ: hỗ trợ phòng sinh hoạt và giáo viên phụ trách cho ba câu lạc bộ.", "Example: provides rooms and supervising teachers for three clubs.") },
    { slug: "to-chuc-mau", name: i("Tổ chức Cộng đồng Mẫu", "Sample Community Group"), kind: "to-chuc", description: i("Ví dụ: phối hợp khảo sát và tổ chức hoạt động tình nguyện tại địa phương.", "Example: helps survey needs and run local volunteering.") },
    { slug: "doanh-nghiep-mau", name: i("Doanh nghiệp Mẫu", "Sample Company"), kind: "doanh-nghiep", description: i("Ví dụ: tài trợ linh kiện cho xưởng sáng tạo và góp ý sản phẩm mẫu.", "Example: donates components and gives prototype feedback.") },
    { slug: "nha-xuat-ban-mau", name: i("Nhà sách Mẫu", "Sample Bookshop"), kind: "doanh-nghiep", description: i("Ví dụ: tặng sách cho Thư viện mở mỗi học kỳ.", "Example: donates books to the Open Library each term.") },
  ],
  advisors: [
    { id: "a1", name: "TS. Trần Hải Đăng", position: i("Cố vấn nghiên cứu (nhân vật minh hoạ)", "Research advisor (illustrative)"), field: i("Phương pháp nghiên cứu, thống kê ứng dụng", "Research methods, applied statistics"), bio: i("Góp ý đề tài hai tuần một lần, tập trung vào cách đặt câu hỏi và đọc số liệu.", "Reviews topics every two weeks, focusing on questions and data."), photo: "", clubs: [CLUBS[0].name] },
    { id: "a2", name: "ThS. Mai Lan Anh", position: i("Cố vấn mỹ thuật (nhân vật minh hoạ)", "Arts advisor (illustrative)"), field: i("Hội họa, tổ chức triển lãm", "Painting, exhibition design"), bio: i("Hướng dẫn kỹ thuật và cách dựng không gian trưng bày.", "Teaches technique and exhibition layout."), photo: "", clubs: [CLUBS[1].name] },
    { id: "a3", name: "Anh Lương Tuấn Kiệt", position: i("Cố vấn sản phẩm (nhân vật minh hoạ)", "Product advisor (illustrative)"), field: i("Thiết kế sản phẩm, thử nghiệm với người dùng", "Product design, user testing"), bio: i("Giúp nhóm thu hẹp ý tưởng và thử bản mẫu sớm.", "Helps teams narrow ideas and test early."), photo: "", clubs: [CLUBS[5].name] },
  ],
};
