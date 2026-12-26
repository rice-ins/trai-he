import type { EventType } from "@clb/shared/domain/event";
import type { PublicEventDetail } from "@/lib/events";
import type { PublicProjectDetail } from "@/lib/projects";
import { CLUBS } from "./clubs";
import { VOLUNTEER_CALL } from "./volunteer-call";

const i = (vi: string, en: string) => ({ vi, en });
const img = (n: string) => `/demo/${n}.webp`;
const clubRef = (n: number) => ({ name: CLUBS[n - 1].name, slug: CLUBS[n - 1].slug });
/** Ngày cách hôm nay n ngày, để sự kiện minh hoạ luôn có cái sắp diễn ra */
const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const year = new Date().getFullYear();

type P = Omit<PublicProjectDetail, "project_code" | "club" | "cover" | "beneficiaries"> & { club: number; cover: string; beneficiaries?: string };
const team = (...n: string[]) => n.map((name, k) => ({ name, role: k ? ("member" as const) : ("lead" as const) }));
const RAW: P[] = [
  { club: 1, cover: "project-water", name: i("Nước sinh hoạt quanh trường em có sạch không?", "How clean is the water around our school?"), status: "running", start_date: day(-45), end_date: day(60), progress: 55,
    goals: "Đo chất lượng nước ở 12 điểm quanh trường và lập bản đồ dễ hiểu cho người dân.", content: "Nhóm lấy mẫu nước hai tuần một lần, đo độ pH, độ đục và nhiệt độ bằng bộ dụng cụ cầm tay. Mỗi lần đo có hai người ghi chép độc lập để đối chiếu.\n\nSau khi đủ số liệu, nhóm sẽ vẽ bản đồ, so sánh giữa mùa mưa và mùa khô, rồi trình bày với ban giám hiệu và tổ dân phố.", outputs: "Bộ số liệu 12 điểm đo trong 3 tháng\nMột bản đồ chất lượng nước\nMột poster trình bày kết quả", beneficiaries: "Học sinh và người dân khu vực quanh trường", result: "", team: team("Nguyễn Minh Khôi", "Lê Bảo Châu", "Trần Gia Huy", "Phạm Ngọc Diệp") },
  { club: 2, cover: "project-mural", name: i("Triển lãm “Phố trong mắt em”", "“The street as I see it” exhibition"), status: "completed", start_date: day(-120), end_date: day(-20), progress: 100,
    goals: "Trưng bày tranh và ảnh của học sinh về con phố mình đi qua mỗi ngày.", content: "Mỗi thành viên chọn một góc phố quen, quay lại ở ba thời điểm khác nhau trong ngày, rồi kể lại bằng tranh hoặc ảnh. Nhóm tự dựng không gian, viết chú thích và hướng dẫn khách xem.", outputs: "40 tác phẩm hoàn chỉnh\nBa ngày mở cửa\nMột tập ảnh kỷ yếu", beneficiaries: "Học sinh trong trường và khách tham quan", result: "Trưng bày 42 tác phẩm trong ba ngày. Nhóm rút kinh nghiệm: cần thêm một buổi thử ánh sáng và viết chú thích sớm hơn một tuần.", team: team("Phạm Thu Hà", "Đỗ Quang Minh", "Vũ Ngọc Anh", "Tô Hoài An", "Dương Khánh Vy") },
  { club: 3, cover: "project-books", name: i("Tủ sách nhỏ cho điểm trường xa", "Small bookshelves for remote schools"), status: "running", start_date: day(-30), end_date: day(75), progress: 40,
    goals: "Lập ba tủ sách, mỗi tủ 150 cuốn, tại ba điểm trường còn thiếu sách.", content: "Nhóm nhận sách cũ, kiểm tra và sửa gáy, phân loại theo lứa tuổi, dán nhãn và lập danh mục. Trước khi chuyển sách, nhóm gọi cho giáo viên ở điểm trường để hỏi các em đang thích đọc gì.", outputs: "Ba tủ sách đã lắp đặt\n450 cuốn sách được phân loại\nMột buổi đọc cùng học sinh tại mỗi điểm trường", beneficiaries: "Học sinh tiểu học tại ba điểm trường", result: "", team: team("Bùi Thanh Tâm", "Hoàng Gia Hân", "Mai Đức Long") },
  { club: 4, cover: "project-trees", name: i("Một trăm cây xanh cho khu tập thể", "A hundred trees for our neighbourhood"), status: "approved", start_date: day(12), end_date: day(110), progress: 0,
    goals: "Trồng và chăm 100 cây trong ba tháng đầu, giai đoạn cây dễ chết nhất.", content: "Trồng cây chỉ mất một buổi sáng, giữ cho cây sống mới là việc khó. Nhóm chia khu vực thành 10 cụm, mỗi cụm có hai bạn tưới và chụp ảnh theo dõi hằng tuần cùng người dân.", outputs: "100 cây được trồng\nÍt nhất 80 cây còn sống sau ba tháng\nNhật ký theo dõi từng cụm cây", beneficiaries: "Người dân khu tập thể", result: "", team: team("Đặng Quốc Bảo", "Ngô Khánh Linh", "Hồ Anh Thư", "Lâm Chí Kiên") },
  { club: 5, cover: "project-forum", name: i("Diễn đàn “Áp lực điểm số”", "“Grade pressure” student forum"), status: "completed", start_date: day(-90), end_date: day(-35), progress: 100,
    goals: "Tạo một buổi trò chuyện thẳng thắn giữa học sinh, phụ huynh và thầy cô.", content: "Nhóm khảo sát ẩn danh trước diễn đàn, chọn năm câu hỏi được quan tâm nhất và mời chuyên viên tâm lý tham gia. Người điều phối được tập trước cách xử lý khi cuộc trao đổi trở nên căng thẳng.", outputs: "Một khảo sát ẩn danh\nMột diễn đàn 120 phút\nBản tóm tắt gửi nhà trường", beneficiaries: "Học sinh THPT và phụ huynh", result: "Diễn đàn diễn ra đúng kế hoạch, bản tóm tắt gồm sáu đề xuất đã được gửi tới nhà trường.", team: team("Trịnh Đức Anh", "Lý Phương Vy", "Phùng Minh Quân") },
  { club: 6, cover: "project-device", name: i("Thùng rác biết nhắc phân loại", "A bin that reminds you to sort"), status: "reporting", start_date: day(-80), end_date: day(8), progress: 90,
    goals: "Làm bản mẫu thùng rác có đèn và âm thanh nhắc phân loại, chi phí thấp.", content: "Nhóm quan sát căng tin trong một tuần và nhận ra phần lớn bạn bỏ nhầm vì không kịp đọc nhãn. Bản mẫu dùng cảm biến khoảng cách, đèn màu và một câu nhắc ngắn khi có người tới gần.", outputs: "Một bản mẫu hoạt động\nKết quả thử nghiệm trong hai tuần\nHướng dẫn lắp ráp", beneficiaries: "Học sinh dùng căng tin", result: "", team: team("Cao Nhật Minh", "Tạ Hải Yến", "Đoàn Tuấn Khải") },
];
export const PROJECTS: PublicProjectDetail[] = RAW.map((p, k) => ({ ...p, beneficiaries: p.beneficiaries ?? "", club: clubRef(p.club), cover: img(p.cover), project_code: `DA-${year}-${String(k + 1).padStart(4, "0")}` }));

/** Ngày đầu tiên rơi vào đúng thứ (0 = Chủ nhật), tính từ n ngày nữa */
const onWeekday = (n: number, weekday: number) => {
  const d = new Date(Date.now() + n * 86400_000);
  return day(n + ((weekday - d.getUTCDay() + 7) % 7));
};
type E = { weekday: number; club: number; type: EventType; name: { vi: string; en: string }; cover: string; in: number; from: string; to: string; location: string; online?: boolean; capacity: number; taken: number; open?: boolean; approve?: boolean; content: { vi: string; en: string }; summary?: string };
const EV: E[] = [
  { club: 2, type: "workshop", name: i("Workshop màu nước cho người mới", "Watercolour for beginners"), cover: "event-paint", in: 3, weekday: 0, from: "08:30", to: "11:30", location: "Phòng Mỹ thuật, tầng 1", capacity: 30, taken: 22, open: true,
    content: i("Bạn chưa từng cầm cọ? Buổi này dành cho bạn.\n\nChúng ta sẽ làm quen với ba kỹ thuật cơ bản: loang màu ướt, chồng lớp và để trống giấy trắng. Cuối buổi, mỗi người mang về một bức tranh khổ nhỏ.\n\nHọa cụ có sẵn. Bạn chỉ cần mặc áo không sợ dính màu.", "Never held a brush? This session is for you.\n\nWe will try three basic techniques: wet-on-wet, layering and leaving white paper. Everyone takes home a small painting.\n\nMaterials are provided. Just wear something you do not mind staining.") },
  { club: 5, type: "seminar", name: i("Tọa đàm: Nói trước đám đông không cần hoàn hảo", "Talk: public speaking does not have to be perfect"), cover: "event-talk", in: 8, weekday: 5, from: "18:00", to: "20:00", location: "Hội trường nhỏ, tầng 2", capacity: 120, taken: 64, open: true,
    content: i("Tim đập nhanh, tay run và quên chữ là chuyện bình thường. Tọa đàm chia sẻ cách chuẩn bị một bài nói ngắn, cách dùng khoảng lặng và cách đi tiếp khi lỡ quên.\n\nPhần cuối dành cho 10 bạn muốn thử nói 60 giây ngay trên sân khấu, có góp ý nhẹ nhàng.", "A racing heart, shaky hands and a blank mind are all normal. This talk covers preparing a short speech, using silence and carrying on after a slip.\n\nAt the end, ten people can try a 60-second talk on stage with friendly feedback.") },
  { club: 3, type: "reading", name: i("Đọc sách nhóm: Truyện ngắn Nam Cao", "Reading group: short stories by Nam Cao"), cover: "event-reading", in: 12, weekday: 3, from: "17:00", to: "18:30", location: "Thư viện, khu đọc mở", capacity: 20, taken: 20,
    content: i("Đọc trước truyện ngắn “Lão Hạc” rồi tới trò chuyện. Không ai chấm điểm cảm nhận của bạn.\n\nCâu hỏi gợi mở: Lão Hạc có lựa chọn nào khác không? Người kể chuyện có công bằng với ông không?", "Read the short story “Lão Hạc” beforehand and come to talk. Nobody grades your opinion.") },
  { club: 6, type: "competition", name: i("Ngày hội ý tưởng: 24 giờ làm bản mẫu", "Idea day: 24 hours to build a prototype"), cover: "event-hack", in: 18, weekday: 6, from: "08:00", to: "17:00", location: "Xưởng sáng tạo, tầng trệt", capacity: 60, taken: 35, open: true, approve: true,
    content: i("Đi theo nhóm 3–5 người hoặc đăng ký một mình để được ghép nhóm.\n\nSáng: nhận đề, tìm người dùng, chốt vấn đề. Chiều: làm bản mẫu và trình bày trong 5 phút. Ban giám khảo chấm theo ba câu hỏi: vấn đề có thật không, bản mẫu có thử được không, nhóm học được gì.", "Come as a team of three to five, or sign up alone and be matched.\n\nMorning: get the brief, find users, define the problem. Afternoon: build a prototype and pitch it in five minutes.") },
  { club: 4, type: "volunteer", name: i("Chủ nhật xanh: dọn dẹp và trồng cây", "Green Sunday: clean-up and tree planting"), cover: "event-green", in: 26, weekday: 0, from: "07:00", to: "11:00", location: "Sân trường, điểm tập trung số 1", capacity: 80, taken: 41, open: true,
    content: i("Mang theo mũ, bình nước và găng tay nếu có. Nhóm phụ trách chuẩn bị dụng cụ, nước uống và túi sơ cứu.\n\nBạn dưới 18 tuổi cần có sự đồng ý của phụ huynh trong hồ sơ trước ngày tham gia.", "Bring a hat, a water bottle and gloves if you have them. Tools, water and a first-aid kit are provided.\n\nParticipants under 18 need parental consent on their profile beforehand.") },
  { club: 2, type: "exhibition", name: i("Đêm nhạc và ánh đèn cuối học kỳ", "End-of-term night of music and lights"), cover: "event-music", in: -22, weekday: 6, from: "18:30", to: "21:00", location: "Sân khấu ngoài trời", capacity: 200, taken: 187,
    content: i("Mười hai tiết mục do thành viên tự chọn, tự tập và tự dàn dựng.", "Twelve acts chosen, rehearsed and staged by our members."), summary: "Mười hai tiết mục, một lần mất điện bốn phút và cả sân bật đèn điện thoại hát tiếp. Lần sau nhóm hậu cần sẽ chuẩn bị nguồn điện dự phòng." },
  { club: 1, type: "seminar", name: i("Hướng dẫn đọc một bài báo khoa học", "How to read a scientific paper"), cover: "event-science", in: -38, weekday: 6, from: "08:30", to: "10:30", location: "Phòng Lab 2, tầng 3", capacity: 40, taken: 33,
    content: i("Đọc tóm tắt, nhìn hình trước, rồi mới tới phương pháp. Buổi học thực hành trên một bài báo ngắn.", "Read the abstract, look at the figures, then the methods. A hands-on session with a short paper."), summary: "Các bạn thích nhất phần tập đọc biểu đồ trước khi đọc chữ." },
];
export const EVENTS: PublicEventDetail[] = [VOLUNTEER_CALL, ...EV.map((e, k) => {
  const d = onWeekday(e.in, e.weekday);
  const past = e.in < 0;
  const full = e.taken >= e.capacity;
  return {
    event_code: `SK-${year}-${String(k + 1).padStart(4, "0")}`, name: e.name, type: e.type, club: clubRef(e.club), starts_at: `${d}T${e.from}:00+07:00`, ends_at: `${d}T${e.to}:00+07:00`, register_deadline: null, format: e.online ? "online" as const : "offline" as const,
    location: e.location, audience: e.open ? "public" as const : "members" as const, needs_approval: !!e.approve, banner: img(e.cover), status: past ? "ended" as const : "approved" as const, capacity: e.capacity, left: Math.max(0, e.capacity - e.taken), block: past ? "closed" as const : full ? "full" as const : "" as const,
    content: e.content, summary: e.summary ?? "",
  };
})].sort((a, b) => b.starts_at.localeCompare(a.starts_at));
