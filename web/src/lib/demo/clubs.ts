import type { Club } from "@/lib/clubs";

/** Nội dung minh hoạ của 6 CLB. Tên CLB theo SRS 1.3; lịch, địa điểm và tên người là ví dụ */
const i = (vi: string, en: string) => ({ vi, en });
const img = (n: string) => `/demo/${n}.webp`;
const audience = i("Học sinh THCS, THPT\nSinh viên đại học, cao đẳng", "Lower and upper secondary students\nUniversity and college students");

const club = (n: number, slug: string, c: Omit<Club, "id" | "club_code" | "slug" | "logo" | "status" | "recruiting" | "audience">, recruiting = true): Club => ({
  id: `demo-club-${n}`, club_code: `CLUB0${n}`, slug, logo: "", status: "active", recruiting, audience, ...c,
});

export const CLUBS: Club[] = [
  club(1, "nghien-cuu-khoa-hoc", {
    name: i("CLB Nghiên cứu khoa học", "Research & Innovation Club"), cover: img("club-research"),
    summary: i("Đặt câu hỏi, thu thập dữ liệu và trình bày kết quả như một nhà nghiên cứu trẻ.", "Ask questions, collect data and present results like a young researcher."),
    description: i(
      "Bạn không cần giỏi sẵn môn nào để bắt đầu nghiên cứu. Bạn cần một câu hỏi khiến mình tò mò, và một nhóm sẵn sàng đi tìm câu trả lời cùng.\n\nMỗi học kỳ, câu lạc bộ chia thành các nhóm 4–6 người. Mỗi nhóm chọn một đề tài gần với đời sống, lập kế hoạch khảo sát hoặc thí nghiệm, gặp cố vấn hai tuần một lần và trình bày kết quả ở buổi tổng kết.\n\nThành viên mới được hướng dẫn từ đầu: cách đọc tài liệu, đặt giả thuyết, làm phiếu khảo sát, xử lý số liệu bằng bảng tính và trích dẫn nguồn đúng cách.",
      "You do not need to be top of the class to start doing research. You need a question that makes you curious and a team willing to look for the answer with you.\n\nEach term the club splits into teams of four to six. Every team picks a topic close to daily life, plans a survey or experiment, meets an advisor every two weeks and presents its findings at the end of term.",
    ),
    goals: i("Làm quen với phương pháp nghiên cứu khoa học\nHoàn thành ít nhất một đề tài theo nhóm mỗi học kỳ\nTrình bày kết quả bằng poster hoặc báo cáo ngắn", "Get to know research methods\nComplete at least one team topic each term\nPresent results as a poster or short report"),
    benefits: i("Được cố vấn chuyên môn góp ý trực tiếp cho đề tài\nDùng chung kho tài liệu và biểu mẫu nghiên cứu\nĐề tài được nghiệm thu tự vào hồ sơ năng lực", "Direct feedback from an expert advisor\nShared research materials and templates\nAccepted topics go straight into your portfolio"),
    requirements: i("Tham gia ít nhất 2 buổi sinh hoạt mỗi tháng\nTôn trọng sự trung thực khi thu thập và trích dẫn dữ liệu", "Join at least two meetings a month\nBe honest when collecting and citing data"),
    location: i("Phòng Lab 2, tầng 3 (ví dụ)", "Lab 2, third floor (example)"), schedule: i("Thứ Bảy, 8:30 – 10:30\nHai tuần một lần", "Saturday, 8:30 – 10:30\nEvery two weeks"),
  }),
  club(2, "nghe-thuat", {
    name: i("CLB Nghệ thuật", "Arts & Creativity Club"), cover: img("club-arts"),
    summary: i("Vẽ, nhiếp ảnh, âm nhạc và sân khấu: nơi tác phẩm của bạn có người xem.", "Painting, photography, music and stage: a place where your work finds an audience."),
    description: i(
      "Ở đây không có đề bài phải vẽ cho đúng. Mỗi tháng câu lạc bộ mở một chủ đề, bạn chọn chất liệu của mình: màu nước, ảnh chụp, bài hát, một phân đoạn kịch.\n\nBuổi sinh hoạt gồm một giờ hướng dẫn kỹ thuật và một giờ thực hành. Cuối mỗi học kỳ, các tác phẩm được trưng bày hoặc biểu diễn trước khán giả thật.\n\nNếu bạn thích đứng sau sân khấu hơn, nhóm hậu cần luôn cần người dựng không gian, chỉnh ánh sáng và chụp ảnh sự kiện.",
      "There is no right way to paint here. Each month the club opens a theme and you choose your medium: watercolour, photography, a song, a short scene.\n\nMeetings combine an hour of technique with an hour of practice. At the end of each term the work is exhibited or performed for a real audience.",
    ),
    goals: i("Phát triển năng khiếu nghệ thuật\nTổ chức triển lãm và buổi biểu diễn mỗi học kỳ\nGiới thiệu tác phẩm của thành viên tới cộng đồng", "Develop artistic talent\nRun an exhibition and a performance each term\nShow members' work to the community"),
    benefits: i("Dùng chung hoạ cụ, đạo cụ và thiết bị âm thanh\nCó không gian trưng bày tác phẩm\nTác phẩm được lưu vào hồ sơ năng lực", "Shared art supplies, props and sound equipment\nA space to exhibit your work\nWorks saved to your portfolio"),
    requirements: i("Yêu thích nghệ thuật, không cần biết trước\nGiữ gìn dụng cụ chung", "A love of the arts, no experience needed\nTake care of shared equipment"),
    location: i("Phòng Mỹ thuật, tầng 1 (ví dụ)", "Art room, first floor (example)"), schedule: i("Chủ nhật, 14:00 – 16:30\nHằng tuần", "Sunday, 14:00 – 16:30\nEvery week"),
  }),
  club(3, "thu-vien-mo", {
    name: i("CLB Thư viện mở", "Open Library Club"), cover: img("club-library"),
    summary: i("Đọc cùng nhau, viết review và đưa sách tới nơi còn thiếu.", "Read together, write reviews and take books where they are needed."),
    description: i(
      "Câu lạc bộ quản lý Thư viện mở: chọn sách, phân loại, cho mượn và viết bài giới thiệu để bạn khác biết nên đọc gì tiếp theo.\n\nMỗi tháng có một buổi đọc sách nhóm. Mọi người đọc trước một chương hoặc một truyện ngắn, rồi cùng nói về điều mình thích, chưa hiểu, hoặc không đồng ý.\n\nMùa hè, nhóm gom sách cũ còn tốt, sửa lại bìa và lập tủ sách nhỏ tại các điểm trường.",
      "The club runs the Open Library: choosing books, sorting, lending and writing introductions that help others decide what to read next.\n\nOnce a month there is a reading group. Everyone reads a chapter or short story first, then talks about what they liked, did not understand or disagreed with.",
    ),
    goals: i("Lan tỏa thói quen đọc sách\nXây dựng tủ sách và kho tài liệu được phép chia sẻ\nTổ chức đọc sách nhóm hằng tháng", "Spread the habit of reading\nBuild bookshelves and a library of shareable materials\nRun a monthly reading group"),
    benefits: i("Ưu tiên mượn sách mới\nĐược hướng dẫn viết review và biên tập\nGặp gỡ người viết, người làm sách", "First pick of new books\nGuidance on writing and editing reviews\nMeet writers and publishers"),
    requirements: i("Trực thư viện ít nhất 1 buổi mỗi tháng\nGiữ sách sạch và trả đúng hạn", "One library shift a month\nKeep books clean and return them on time"),
    location: i("Thư viện, khu đọc mở (ví dụ)", "Library, open reading area (example)"), schedule: i("Thứ Tư, 17:00 – 18:30\nHằng tuần", "Wednesday, 17:00 – 18:30\nEvery week"),
  }),
  club(4, "tinh-nguyen-vien", {
    name: i("CLB Tình nguyện viên", "Volunteer & Community Club"), cover: img("club-volunteer"),
    summary: i("Việc nhỏ, làm đều và làm an toàn, vì cộng đồng quanh mình.", "Small, steady and safe work for the community around us."),
    description: i(
      "Tình nguyện ở đây bắt đầu bằng câu hỏi: nơi đó thật sự cần gì? Nhóm khảo sát trước, nói chuyện với người địa phương, rồi mới lên kế hoạch.\n\nCác hoạt động thường kỳ gồm trồng cây, dọn rác khu dân cư, kèm em nhỏ học bài và gom đồ dùng học tập. Mỗi chuyến đi có người phụ trách an toàn và danh sách liên hệ phụ huynh.\n\nBạn chưa đủ 18 tuổi vẫn tham gia được khi có sự đồng ý của phụ huynh.",
      "Volunteering here starts with a question: what does this place really need? The team visits first, talks to local people and only then makes a plan.\n\nRegular activities include tree planting, neighbourhood clean-ups, helping younger children study and collecting school supplies. Every trip has a safety lead and a list of parent contacts.",
    ),
    goals: i("Tổ chức hoạt động tình nguyện an toàn, có ý nghĩa\nHỗ trợ trẻ em và cộng đồng\nRèn tinh thần trách nhiệm xã hội", "Run safe, meaningful volunteer activities\nSupport children and the community\nBuild a sense of social responsibility"),
    benefits: i("Được tập huấn kỹ năng an toàn và sơ cứu cơ bản\nGiờ hoạt động được ghi nhận trong hồ sơ\nLàm việc cùng các tổ chức địa phương", "Training in safety and basic first aid\nHours recorded in your portfolio\nWork alongside local organisations"),
    requirements: i("Có sự đồng ý của phụ huynh nếu dưới 18 tuổi\nTuân thủ hướng dẫn của người phụ trách an toàn", "Parental consent if under 18\nFollow the safety lead's instructions"),
    location: i("Sân trường, điểm tập trung số 1 (ví dụ)", "School yard, meeting point 1 (example)"), schedule: i("Chủ nhật đầu tháng, 7:00 – 11:00", "First Sunday of the month, 7:00 – 11:00"),
  }),
  club(5, "lanh-dao-tre", {
    name: i("CLB Lãnh đạo trẻ", "Young Leaders Club"), cover: img("club-leaders"),
    summary: i("Tập dẫn dắt nhóm, nói trước đám đông và tổ chức diễn đàn học sinh.", "Practise leading a team, speaking in public and running student forums."),
    description: i(
      "Lãnh đạo ở đây là chia việc rõ ràng, lắng nghe và chịu trách nhiệm tới cùng. Bạn sẽ luân phiên làm trưởng nhóm, thư ký và người phản biện.\n\nMỗi buổi gồm một bài nói ba phút, một tình huống nhóm và phần góp ý theo mẫu. Sau hai tháng, các nhóm cùng tổ chức một diễn đàn thật: chọn chủ đề, mời diễn giả, điều phối và tổng kết.",
      "Leadership here means sharing work clearly, listening and seeing things through. You take turns as team lead, secretary and critic.\n\nEach session has a three-minute talk, a team exercise and structured feedback. After two months the teams run a real forum together: choosing a theme, inviting speakers, moderating and summing up.",
    ),
    goals: i("Rèn kỹ năng lãnh đạo và làm việc nhóm\nTổ chức diễn đàn học sinh, sinh viên\nThực hành lập kế hoạch và điều phối sự kiện", "Build leadership and teamwork skills\nOrganise student forums\nPractise planning and coordinating events"),
    benefits: i("Luyện nói trước đám đông mỗi tuần\nĐược giao vai trò thật trong sự kiện chung\nVai trò lãnh đạo được xác nhận trong hồ sơ", "Weekly public speaking practice\nReal roles in shared events\nLeadership roles verified in your portfolio"),
    requirements: i("Sẵn sàng nhận góp ý\nTham gia đủ một vòng 8 buổi", "Open to feedback\nComplete a round of eight sessions"),
    location: i("Hội trường nhỏ, tầng 2 (ví dụ)", "Small hall, second floor (example)"), schedule: i("Thứ Sáu, 17:30 – 19:00\nHằng tuần", "Friday, 17:30 – 19:00\nEvery week"),
  }),
  club(6, "sang-tao-khoi-nghiep", {
    name: i("CLB Sáng tạo và Khởi nghiệp", "Innovation & Entrepreneurship Club"), cover: img("club-startup"),
    summary: i("Biến ý tưởng thành sản phẩm giải quyết một vấn đề có thật.", "Turn ideas into products that solve a real problem."),
    description: i(
      "Một ý tưởng hay chưa đủ. Câu lạc bộ giúp bạn đi hết vòng: tìm vấn đề, nói chuyện với người dùng, làm bản mẫu, thử, sửa và thuyết trình.\n\nThành viên làm việc theo nhóm gồm người làm sản phẩm, người thiết kế và người kể chuyện. Bản mẫu có thể là mô hình giấy, ứng dụng đơn giản hoặc một thiết bị điện tử nhỏ.\n\nMỗi học kỳ có một ngày trình diễn sản phẩm, với góp ý của người đang làm nghề.",
      "A good idea is not enough. The club takes you through the whole loop: find a problem, talk to users, build a prototype, test, fix and pitch.\n\nTeams combine a maker, a designer and a storyteller. A prototype can be a paper model, a simple app or a small electronic device.",
    ),
    goals: i("Nuôi dưỡng tư duy sáng tạo\nPhát triển sản phẩm giải quyết vấn đề xã hội\nLàm quen với cách xây dựng dự án khởi nghiệp", "Nurture creative thinking\nDevelop products that solve social problems\nLearn how a start-up project is built"),
    benefits: i("Dùng chung bộ linh kiện và máy tính\nĐược người làm nghề góp ý sản phẩm\nCơ hội trình diễn trước đối tác", "Shared components and computers\nProduct feedback from professionals\nA chance to pitch to partners"),
    requirements: i("Mang theo ít nhất một vấn đề bạn muốn giải quyết\nLàm việc theo nhóm", "Bring at least one problem you want to solve\nWork in a team"),
    location: i("Xưởng sáng tạo, tầng trệt (ví dụ)", "Maker space, ground floor (example)"), schedule: i("Thứ Bảy, 14:00 – 17:00\nHằng tuần", "Saturday, 14:00 – 17:00\nEvery week"),
  }, false),
];

export const BOARDS: Record<string, { role: "club_leader" | "club_vice" | "advisor"; name: string }[]> = Object.fromEntries(
  [["Nguyễn Minh Khôi", "Lê Bảo Châu", "TS. Trần Hải Đăng"], ["Phạm Thu Hà", "Đỗ Quang Minh", "ThS. Mai Lan Anh"], ["Bùi Thanh Tâm", "Hoàng Gia Hân", "ThS. Vũ Ngọc Lâm"], ["Đặng Quốc Bảo", "Ngô Khánh Linh", "Cô Phan Thu Trang"], ["Trịnh Đức Anh", "Lý Phương Vy", "ThS. Đinh Hoàng Nam"], ["Cao Nhật Minh", "Tạ Hải Yến", "Anh Lương Tuấn Kiệt"]].map((n, k) => [
    CLUBS[k].slug, [{ role: "club_leader" as const, name: n[0] }, { role: "club_vice" as const, name: n[1] }, { role: "advisor" as const, name: n[2] }],
  ]),
);
