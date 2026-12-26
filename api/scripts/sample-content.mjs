/**
 * Nội dung ban đầu cho website, viết theo tài liệu SRS — để trang không trống khi mới cài.
 * Chỉ ghi vào mục CHƯA có nội dung; Ban điều hành sửa lại trong trang quản trị bất cứ lúc nào.
 */
const i = (vi, en) => ({ vi, en });

export const SAMPLE_ENTRIES = {
  site: {
    name: i("Light Up Your Talent Future", "Light Up Your Talent Future"),
    tagline: i("Khám phá đam mê. Phát triển tài năng. Kiến tạo giá trị.", "Discover Your Passion. Develop Your Talent. Create Your Impact."),
    logo: "", email: "", phone: "", address: i("", ""), socials: [], menu: [], footerNote: i("", ""), policyLinks: [],
  },
  home: {
    banners: [],
    intro: {
      title: i("Câu lạc bộ Thắp sáng Tài năng Trẻ", "The Young Talent Club"),
      body: i(
        "Câu lạc bộ Thắp sáng Tài năng Trẻ là nơi học sinh, sinh viên tham gia các câu lạc bộ theo lĩnh vực mình yêu thích, cùng nhau làm dự án, tổ chức sự kiện và tham gia hoạt động ngoại khóa.\n\nMỗi hoạt động bạn tham gia được ghi lại thành hồ sơ năng lực cá nhân, có xác nhận của người phụ trách.",
        "The Young Talent Club is where students join clubs in the fields they love, run projects together, organise events and take part in extracurricular activities.\n\nEvery activity you join is recorded in a personal portfolio, verified by the people in charge.",
      ),
      image: "",
    },
    stats: [
      { value: 6, suffix: "", label: i("Câu lạc bộ theo lĩnh vực", "Clubs by field") },
      { value: 0, suffix: "đ", label: i("Phí thành viên", "Membership fee") },
    ],
    stories: [],
    joinCta: { title: i("", ""), body: i("", "") },
  },
  about: {
    mission: i(
      "Tạo môi trường để học sinh, sinh viên khám phá đam mê, phát triển tài năng và tạo ra giá trị cho cộng đồng thông qua hoạt động câu lạc bộ, dự án và sự kiện.",
      "To give students a place to discover their passion, develop their talent and create value for the community through clubs, projects and events.",
    ),
    vision: i(
      "Trở thành nền tảng quản lý hoạt động và phát triển năng lực thanh thiếu niên, kết nối nhà trường, chuyên gia, tổ chức xã hội và đối tác.",
      "To become a platform for youth activities and talent development that connects schools, experts, social organisations and partners.",
    ),
    values: [
      { title: i("Khám phá đam mê", "Discover your passion"), body: i("Thử sức ở nhiều lĩnh vực để tìm ra điều mình thật sự yêu thích.", "Try different fields to find what you truly love.") },
      { title: i("Phát triển tài năng", "Develop your talent"), body: i("Rèn luyện qua dự án thật, có cố vấn chuyên môn đồng hành.", "Grow through real projects with expert advisors alongside you.") },
      { title: i("Kiến tạo giá trị", "Create your impact"), body: i("Mỗi dự án hướng tới một kết quả có ích cho cộng đồng.", "Every project aims for a result that benefits the community.") },
    ],
    structure: [
      { title: i("Viện RIVA", "RIVA Institute"), body: i("Đơn vị bảo trợ\nĐịnh hướng\nGiám sát chất lượng", "Sponsor\nDirection\nQuality oversight") },
      { title: i("Ban cố vấn", "Advisory Board"), body: i("Chuyên gia\nNhà khoa học\nGiảng viên", "Experts\nScientists\nLecturers") },
      { title: i("Ban điều hành câu lạc bộ", "Executive Board"), body: i("Chủ nhiệm\nPhó Chủ nhiệm\nThư ký\nĐiều phối viên", "Leader\nVice Leader\nSecretary\nCoordinator") },
      { title: i("Các câu lạc bộ trực thuộc", "Member clubs"), body: i("Nghiên cứu khoa học\nNghệ thuật\nThư viện mở\nTình nguyện viên\nLãnh đạo trẻ\nSáng tạo & Khởi nghiệp", "Research & Innovation\nArts & Creativity\nOpen Library\nVolunteer & Community\nYoung Leaders\nInnovation & Entrepreneurship") },
      { title: i("Thành viên", "Members"), body: i("Học sinh\nSinh viên", "School students\nUniversity students") },
    ],
  },
  sponsor: {
    name: i("Viện Nghiên cứu Đổi mới Sáng tạo và Kiểm định Chất lượng (RIVA)", "Research Institute for Innovation and Quality Accreditation (RIVA)"),
    logo: "",
    intro: i("", ""),
    role: i(
      "RIVA là đơn vị bảo trợ của câu lạc bộ: định hướng, cố vấn chuyên môn và giám sát chất lượng đối với các hoạt động thuộc phạm vi bảo trợ. Các hoạt động khác do Ban điều hành và từng câu lạc bộ tổ chức và chịu trách nhiệm.",
      "RIVA is the club's sponsor: it provides direction, expert advice and quality oversight for activities within the scope of its sponsorship. Other activities are organised by, and are the responsibility of, the Executive Board and each club.",
    ),
    website: "",
  },
};

/**
 * Bản nháp chính sách quyền riêng tư, mô tả đúng những gì hệ thống đang làm. Chưa được luật sư duyệt:
 * Ban điều hành cần rà soát theo pháp luật hiện hành (SRS phần 7) và sửa trong Quản trị → Website → Chính sách quyền riêng tư.
 */
SAMPLE_ENTRIES.policy = {
  updated: "2026-12-26",
  body: i(
    `## Chúng tôi lưu những gì
- **Khi đăng ký thành viên:** họ tên, ngày sinh, email, số điện thoại, trường, cấp học, tỉnh/thành phố, lĩnh vực quan tâm, phần giới thiệu. Thành viên dưới 18 tuổi cần thêm họ tên, quan hệ, số điện thoại, email của phụ huynh hoặc người giám hộ và sự đồng ý của họ.
- **Khi tham gia hoạt động:** câu lạc bộ, dự án, nhiệm vụ, sự kiện đã đăng ký và điểm danh, sách đã mượn, nội dung hồ sơ năng lực và minh chứng bạn tải lên.
- **Khi đăng nhập và thao tác:** thời điểm và địa chỉ IP trong nhật ký hệ thống, để bảo vệ tài khoản.

## Dùng để làm gì
Quản lý thành viên, tổ chức hoạt động, xác nhận hồ sơ năng lực và gửi thông báo liên quan. Chúng tôi không bán dữ liệu cá nhân.

## Ai xem được
- Ban điều hành và ban chủ nhiệm câu lạc bộ bạn tham gia, trong phạm vi công việc.
- Trang công khai không hiện số điện thoại, email, ngày sinh. Họ tên có thể hiện trong nhóm thực hiện của dự án công khai; đánh giá sách chỉ hiện tên gọi.
- Hồ sơ năng lực mặc định chỉ bạn xem được. Bạn chọn từng mục để công khai và tắt chia sẻ bất cứ lúc nào. Tệp minh chứng không bao giờ công khai.

## Quyền của bạn
Bạn có thể xem và sửa thông tin trong khu tài khoản. Để yêu cầu bản sao, sửa hoặc xoá dữ liệu, rút lại sự đồng ý, hoặc báo cáo nội dung không phù hợp, hãy dùng trang [Báo cáo và yêu cầu dữ liệu](/vi/bao-cao). Phụ huynh, người giám hộ có thể gửi yêu cầu thay cho con.

## Cookie
Trang chỉ dùng cookie cần thiết để giữ đăng nhập và nhớ ngôn ngữ bạn chọn.`,
    `## What we store
- **When you register:** full name, date of birth, email, phone number, school, education level, province, interests and introduction. Members under 18 also give a parent or guardian's name, relationship, phone, email and consent.
- **When you take part:** clubs, projects, tasks, event registrations and attendance, book loans, portfolio items and the evidence you upload.
- **When you log in and act:** the time and IP address, kept in a system log to protect accounts.

## Why we use it
To manage membership, run activities, verify portfolios and send related notifications. We do not sell personal data.

## Who can see it
- The Executive Board and the board of the clubs you belong to, as needed for their work.
- Public pages never show phone numbers, emails or dates of birth. Full names may appear in the team of a public project; book reviews show a first name only.
- Your portfolio is private by default. You choose each item to show and can stop sharing at any time. Evidence files are never public.

## Your rights
You can view and edit your details in your account. To request a copy, correction or deletion of your data, withdraw consent, or report inappropriate content, use the [Report and data request](/en/bao-cao) page. Parents and guardians may write on a child's behalf.

## Cookies
We only use cookies needed to keep you logged in and remember your language.`,
  ),
};

/** Mô tả ngắn và mục tiêu của 6 CLB khởi tạo, theo club_code */
export const SAMPLE_CLUBS = {
  CLUB01: {
    summary: i("Tập làm nghiên cứu: đặt câu hỏi, thu thập dữ liệu và trình bày kết quả.", "Learn to do research: ask questions, collect data and present results."),
    goals: i("Làm quen với phương pháp nghiên cứu khoa học\nThực hiện đề tài theo nhóm, có cố vấn hướng dẫn\nTrình bày và công bố kết quả", "Get to know scientific research methods\nRun group research topics with an advisor\nPresent and share the results"),
  },
  CLUB02: {
    summary: i("Sáng tác, biểu diễn và trưng bày tác phẩm của học sinh, sinh viên.", "Create, perform and exhibit work by students."),
    goals: i("Phát triển năng khiếu nghệ thuật\nTổ chức triển lãm và buổi biểu diễn\nGiới thiệu tác phẩm của thành viên", "Develop artistic talent\nOrganise exhibitions and performances\nShowcase members' work"),
  },
  CLUB03: {
    summary: i("Đọc sách, viết review và xây dựng tủ sách cho cộng đồng.", "Read, review books and build bookshelves for the community."),
    goals: i("Lan tỏa thói quen đọc sách\nXây dựng tủ sách và kho tài liệu được phép chia sẻ\nTổ chức hoạt động đọc sách nhóm", "Spread the habit of reading\nBuild bookshelves and a library of shareable materials\nRun group reading activities"),
  },
  CLUB04: {
    summary: i("Tham gia các chương trình tình nguyện và dự án vì cộng đồng.", "Take part in volunteer programmes and community projects."),
    goals: i("Tổ chức hoạt động tình nguyện an toàn, có ý nghĩa\nHỗ trợ trẻ em và cộng đồng\nRèn tinh thần trách nhiệm xã hội", "Run safe, meaningful volunteer activities\nSupport children and the community\nBuild a sense of social responsibility"),
  },
  CLUB05: {
    summary: i("Rèn kỹ năng lãnh đạo qua việc điều hành nhóm và tổ chức diễn đàn.", "Build leadership skills by running teams and organising forums."),
    goals: i("Rèn kỹ năng lãnh đạo và làm việc nhóm\nTổ chức diễn đàn học sinh, sinh viên\nThực hành lập kế hoạch và điều phối sự kiện", "Build leadership and teamwork skills\nOrganise student forums\nPractise planning and coordinating events"),
  },
  CLUB06: {
    summary: i("Biến ý tưởng thành sản phẩm giải quyết một vấn đề của xã hội.", "Turn ideas into products that solve a problem in society."),
    goals: i("Nuôi dưỡng tư duy sáng tạo\nPhát triển sản phẩm giải quyết vấn đề xã hội\nLàm quen với cách xây dựng dự án khởi nghiệp", "Nurture creative thinking\nDevelop products that solve social problems\nLearn how a start-up project is built"),
  },
};
