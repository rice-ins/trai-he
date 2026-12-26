import type { LibraryItemDetail } from "@/lib/library";

const i = (vi: string, en: string) => ({ vi, en });
export const CATEGORIES = [
  { id: "demo-cat-1", name: i("Văn học Việt Nam", "Vietnamese literature") },
  { id: "demo-cat-2", name: i("Văn học thế giới", "World literature") },
  { id: "demo-cat-3", name: i("Tài liệu câu lạc bộ", "Club materials") },
];
type B = { title: string; authors: string[]; cat: number; topics: string[]; year: number | null; total: number; left: number; intro: { vi: string; en: string }; reviews?: [string, number, string][]; doc?: boolean };
const RAW: B[] = [
  { title: "Truyện Kiều", authors: ["Nguyễn Du"], cat: 1, topics: ["thơ", "kinh điển"], year: 1820, total: 4, left: 3, intro: i("Truyện thơ Nôm gồm 3.254 câu lục bát, kể về mười lăm năm lưu lạc của Thúy Kiều. Nên đọc chậm, mỗi lần một đoạn, và đọc thành tiếng.", "A verse novel of 3,254 lines following Thúy Kiều through fifteen years of exile. Best read slowly and aloud."), reviews: [["Châu", 5, "Mình đọc mỗi tối một đoạn ngắn, đọc thành tiếng thì dễ hiểu hơn hẳn."], ["Huy", 4, "Nên chọn bản có chú thích điển tích, không thì hơi khó theo."]] },
  { title: "Số đỏ", authors: ["Vũ Trọng Phụng"], cat: 1, topics: ["trào phúng", "tiểu thuyết"], year: 1936, total: 3, left: 1, intro: i("Tiểu thuyết trào phúng về Xuân Tóc Đỏ và những phong trào nửa vời của thành thị thập niên 1930.", "A satirical novel about Red-Haired Xuân and the half-baked fashions of 1930s city life."), reviews: [["Vy", 5, "Buồn cười từ đầu đến cuối, nhưng gấp sách lại thì thấy hơi chạnh lòng."]] },
  { title: "Tắt đèn", authors: ["Ngô Tất Tố"], cat: 1, topics: ["hiện thực", "tiểu thuyết"], year: 1937, total: 3, left: 3, intro: i("Câu chuyện của chị Dậu trong những ngày thúc sưu ở một làng quê Bắc Bộ.", "The story of Mrs Dậu during tax-collection days in a northern village.") },
  { title: "Hai đứa trẻ và những truyện ngắn khác", authors: ["Thạch Lam"], cat: 1, topics: ["truyện ngắn"], year: 1938, total: 2, left: 0, intro: i("Những truyện ngắn nhẹ, gần như không có chuyện gì xảy ra, mà đọc xong vẫn nhớ mãi ánh đèn phố huyện.", "Quiet stories where almost nothing happens, yet the lights of the little town stay with you.") },
  { title: "Hoàng tử bé", authors: ["Antoine de Saint-Exupéry"], cat: 2, topics: ["thiếu nhi", "kinh điển"], year: 1943, total: 5, left: 2, intro: i("Một phi công gặp cậu bé tới từ tiểu hành tinh khác. Cuốn sách nhỏ mà mỗi độ tuổi đọc lại thấy một điều mới.", "A pilot meets a boy from another asteroid. A small book that says something new at every age."), reviews: [["An", 5, "Đọc năm lớp 6 và đọc lại năm lớp 11 như hai cuốn khác nhau."]] },
  { title: "Hai vạn dặm dưới biển", authors: ["Jules Verne"], cat: 2, topics: ["phiêu lưu", "khoa học"], year: 1870, total: 2, left: 2, intro: i("Theo tàu Nautilus của thuyền trưởng Nemo đi qua các đại dương, viết từ thời chưa ai lặn sâu tới thế.", "Cross the oceans aboard Captain Nemo's Nautilus, written before anyone had dived that deep.") },
  { title: "Sherlock Holmes: những vụ án chọn lọc", authors: ["Arthur Conan Doyle"], cat: 2, topics: ["trinh thám"], year: 1892, total: 3, left: 2, intro: i("Các vụ án ngắn, hợp để đọc nhóm: dừng trước đoạn kết và thử cùng suy luận.", "Short cases that suit a reading group: stop before the ending and solve them together.") },
  { title: "Sổ tay làm khảo sát cho người mới", authors: ["CLB Nghiên cứu khoa học"], cat: 3, topics: ["nghiên cứu", "hướng dẫn"], year: null, total: 0, left: 0, doc: true, intro: i("Cách viết câu hỏi không gợi ý, chọn người trả lời, xin phép và làm sạch số liệu. Kèm mẫu phiếu khảo sát.", "How to write neutral questions, choose respondents, ask for consent and clean your data. Includes a template.") },
];
export const ITEMS: LibraryItemDetail[] = RAW.map((b, k) => ({
  id: `demo-${k + 1}`, kind: b.doc ? "document" : "book", title: b.title, authors: b.authors, topics: b.topics, category: CATEGORIES[b.cat - 1].name, cover: "", language: "vi", year: b.year, copies_total: b.total, copies_left: b.left, has_file: !!b.doc,
  rating: { count: b.reviews?.length ?? 0, average: b.reviews ? Math.round((b.reviews.reduce((s, r) => s + r[1], 0) / b.reviews.length) * 10) / 10 : 0 },
  intro: b.intro, publisher: "", rights: b.doc ? "own_work" : "none", rights_note: b.doc ? "Câu lạc bộ tự biên soạn" : "", file_name: b.doc ? "so-tay-khao-sat.pdf" : "", file_access: "members", file_url: "",
  reviews: (b.reviews ?? []).map(([name, rating, body], n) => ({ id: `r${k}-${n}`, name, rating, body, at: "2026-01-01T00:00:00Z" })),
}));
