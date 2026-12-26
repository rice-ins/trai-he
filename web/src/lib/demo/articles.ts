/** Bài viết minh hoạ. Các bài hướng dẫn dùng được thật; bài "tin hoạt động" là ví dụ về cách trình bày */
const i = (vi: string, en: string) => ({ vi, en });
const day = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);
const img = (n: string) => `/demo/${n}.webp`;

export const NEWS = [
  {
    slug: "cach-dat-cau-hoi-nghien-cuu", kind: "tin-hoat-dong", date: day(3), cover: img("news-research"),
    title: i("Từ tò mò tới đề tài: cách đặt một câu hỏi nghiên cứu tốt", "From curiosity to a topic: asking a good research question"),
    summary: i("Câu hỏi quá rộng khiến nhóm bỏ cuộc giữa chừng. Bốn bước dưới đây giúp bạn thu hẹp lại mà vẫn giữ được điều mình tò mò.", "Questions that are too broad make teams give up halfway. Four steps to narrow yours down."),
    body: i(
      `Đa số đề tài dang dở không phải vì nhóm lười, mà vì câu hỏi ban đầu quá to. “Ô nhiễm ảnh hưởng thế nào tới con người?” là câu hỏi của cả một viện nghiên cứu, không phải của bốn học sinh trong ba tháng.

## 1. Bắt đầu từ điều bạn thấy lạ
Ghi lại trong một tuần những điều khiến bạn dừng lại: vì sao góc sân kia luôn đọng nước, vì sao lớp mình buồn ngủ nhất vào tiết ba. Đừng lọc vội.

## 2. Thu hẹp bằng ba từ: ai, ở đâu, khi nào
- **Quá rộng:** Giấc ngủ ảnh hưởng tới việc học thế nào?
- **Vừa sức:** Học sinh khối 10 trường mình ngủ dưới 6 tiếng có thấy khó tập trung hơn trong tiết đầu không?

## 3. Tự hỏi: mình đo được không?
Nếu chưa nghĩ ra cách thu thập dữ liệu, câu hỏi còn quá mơ hồ. Khảo sát, quan sát có bảng ghi, hoặc phép đo đơn giản đều được, miễn là hai người làm sẽ ra kết quả gần giống nhau.

![Nhóm ghi chép và thảo luận quanh bàn](/demo/article-notes.webp)

## 4. Viết ra điều bạn đoán, rồi sẵn sàng sai
Giả thuyết là một câu đoán có thể bị bác bỏ. Kết quả ngược với dự đoán vẫn là kết quả, và thường là phần thú vị nhất khi trình bày.

> Một câu hỏi tốt là câu bạn trả lời được trong thời gian mình có, với công cụ mình có.

## Danh sách tự kiểm tra
1. Người ngoài nhóm đọc câu hỏi có hiểu ngay không?
2. Nhóm cần dữ liệu gì, lấy ở đâu, mất bao lâu?
3. Việc thu thập có ảnh hưởng tới ai không? Đã xin phép chưa?
4. Nếu kết quả ngược với dự đoán, nhóm vẫn có điều để nói chứ?

Khi trả lời được cả bốn câu, bạn đã sẵn sàng gặp cố vấn.`,
      `Most unfinished topics fail because the first question was too big, not because the team was lazy.

## 1. Start with something odd
For a week, write down anything that makes you stop and wonder.

## 2. Narrow it with who, where and when
- **Too broad:** How does sleep affect learning?
- **Just right:** Do Year 10 students at our school who sleep under six hours find it harder to focus in the first lesson?

## 3. Can you measure it?
A survey, a structured observation or a simple measurement all work, as long as two people would get similar results.

![A team taking notes around a table](/demo/article-notes.webp)

## 4. Write down your guess and be ready to be wrong
A result that contradicts your guess is still a result, and often the most interesting part.`,
    ),
  },
  {
    slug: "trien-lam-pho-trong-mat-em", kind: "tin-hoat-dong", date: day(9), cover: img("news-art"),
    title: i("“Phố trong mắt em”: ba ngày, bốn mươi hai tác phẩm", "“The street as I see it”: three days, forty-two works"),
    summary: i("Một góc phố, ba thời điểm trong ngày, và cách mỗi người nhìn thấy một điều khác nhau.", "One street corner, three times of day, and how everyone saw something different."),
    body: i(
      `Yêu cầu của triển lãm rất đơn giản: chọn một góc phố bạn đi qua mỗi ngày, quay lại vào sáng sớm, giữa trưa và lúc lên đèn, rồi kể lại.

## Điều ở lại sau khi dọn phòng
Có bạn vẽ cùng một quán nước ba lần, và chỉ ở bức thứ ba mới nhận ra bà chủ quán luôn ngồi quay lưng ra đường. Có bạn chụp ba mươi tấm ảnh rồi chọn tấm bị nhòe, vì “đó là tấm duy nhất giống cảm giác tan học”.

![Hoạ cụ và màu vẽ](/demo/article-paint.webp)

## Phía sau những bức tường
Nhóm hậu cần mất hai buổi tối để treo tranh ngang tầm mắt người thấp nhất trong đội. Chú thích được viết lại bốn lần, lần cuối chỉ còn hai câu cho mỗi tác phẩm.

## Lần sau sẽ khác
- Thử ánh sáng trước ngày mở cửa ít nhất ba ngày.
- Để giấy và bút ở lối ra. Nhiều khách muốn để lại lời nhắn mà không có chỗ viết.
- Mời khách tự chọn một góc phố của họ.`,
      `The brief was simple: pick a street corner you pass every day, go back at dawn, noon and dusk, and tell us about it.

## What stayed with us
One member drew the same tea stall three times and only in the third picture noticed that the owner always sits with her back to the road.

![Paint and brushes](/demo/article-paint.webp)

## Next time
- Test the lighting at least three days before opening.
- Leave paper and pens by the exit.`,
    ),
  },
  {
    slug: "chuan-bi-minh-chung-cho-ho-so-nang-luc", kind: "thong-bao", date: day(14), cover: img("news-portfolio"),
    title: i("Chuẩn bị minh chứng để hồ sơ năng lực được xác nhận nhanh", "Preparing evidence so your portfolio is verified quickly"),
    summary: i("Người kiểm tra cần trả lời ba câu: có thật không, bạn làm phần nào, và khi nào. Đây là cách giúp họ.", "Reviewers need three answers: did it happen, what did you do, and when."),
    body: i(
      `Mỗi nội dung bạn tự thêm vào hồ sơ cần ít nhất một minh chứng trước khi gửi xác nhận. Minh chứng chỉ bạn và người kiểm tra xem được.

## Minh chứng tốt trả lời ba câu hỏi
1. **Việc này có diễn ra không?** Ảnh, giấy khen, chương trình sự kiện, đường dẫn bài đăng.
2. **Bạn làm phần nào?** Bảng phân công, file có tên bạn, ảnh bạn đang làm việc đó.
3. **Khi nào?** Ngày tháng trên giấy tờ, hoặc mốc thời gian trong ảnh.

## Trước khi bấm “Gửi xác nhận”
- Đặt tên tệp dễ hiểu: *giay-khen-trien-lam-2026.pdf* tốt hơn *IMG_4821.jpg*.
- Ảnh có mặt người khác: xin phép họ trước.
- Che số điện thoại, địa chỉ hoặc thông tin riêng không cần thiết.

## Nếu bị yêu cầu bổ sung
Đó không phải lời từ chối. Đọc lời nhắn, bổ sung rồi gửi lại. Lịch sử các lần gửi được giữ lại nên người kiểm tra không phải bắt đầu từ đầu.

> Dự án được nghiệm thu và sự kiện bạn đã điểm danh tự vào hồ sơ, không cần gửi minh chứng.`,
      `Every item you add yourself needs at least one piece of evidence before you submit it. Only you and the reviewers can open it.

## Good evidence answers three questions
1. **Did it happen?** Photos, certificates, a programme, a link.
2. **What did you do?** A task list, a file with your name on it.
3. **When?** Dates on documents or photos.

> Accepted projects and events you checked in to are added automatically.`,
    ),
  },
  {
    slug: "viet-review-sach-khong-tom-tat", kind: "tin-hoat-dong", date: day(21), cover: img("news-books"),
    title: i("Viết review sách mà không chỉ tóm tắt lại truyện", "Writing a book review that is more than a summary"),
    summary: i("Người đọc review muốn biết cuốn sách có hợp với họ không. Bốn câu hỏi giúp bạn viết xong trong 20 phút.", "Readers want to know whether the book suits them. Four questions to finish a review in 20 minutes."),
    body: i(
      `Bìa sau đã tóm tắt rồi. Điều chỉ bạn mới viết được là cuốn sách đã làm gì với bạn.

## Bốn câu hỏi
- **Mình đọc cuốn này khi nào, vì sao?** Hoàn cảnh giúp người đọc hiểu bạn.
- **Đoạn nào khiến mình dừng lại?** Trích một câu ngắn và nói vì sao.
- **Điều gì mình chưa thích?** Khen toàn bộ thường kém thuyết phục.
- **Ai nên đọc?** “Dành cho bạn vừa chuyển trường” hữu ích hơn “dành cho mọi người”.

![Trang sách đang mở](/demo/article-book.webp)

## Hai điều nên tránh
Đừng tiết lộ kết truyện. Và đừng chép nhận xét từ nơi khác: bài review ngắn, vụng về nhưng là của bạn vẫn có ích hơn.`,
      `The back cover already has the summary. Only you can say what the book did to you.

## Four questions
- **When and why did I read it?**
- **Which passage made me stop?**
- **What did I not like?**
- **Who should read it?**

![An open book](/demo/article-book.webp)`,
    ),
  },
  {
    slug: "mua-tuyen-thanh-vien-hoc-ky-moi", kind: "thong-bao", date: day(27), cover: img("news-recruit"),
    title: i("Mở đợt tuyển thành viên học kỳ mới", "New term membership is open"),
    summary: i("Năm câu lạc bộ đang nhận thành viên. Bạn có thể chọn nhiều câu lạc bộ, mỗi nơi duyệt riêng.", "Five clubs are accepting members. You can choose more than one; each reviews separately."),
    body: i(
      `## Các câu lạc bộ đang tuyển
Nghiên cứu khoa học, Nghệ thuật, Thư viện mở, Tình nguyện viên và Lãnh đạo trẻ.

## Đăng ký trong bốn bước
1. Tạo tài khoản và xác thực email.
2. Chọn một hoặc nhiều câu lạc bộ.
3. Chờ ban chủ nhiệm xem xét; kết quả báo qua email và trong tài khoản.
4. Tham gia buổi sinh hoạt đầu tiên.

Thành viên tham gia miễn phí. Bạn dưới 18 tuổi cần thông tin và sự đồng ý của phụ huynh hoặc người giám hộ.`,
      `## Clubs accepting members
Research, Arts, Open Library, Volunteers and Young Leaders.

## Four steps
1. Create an account and verify your email.
2. Choose one or more clubs.
3. Wait for the club board; results arrive by email and in your account.
4. Come to your first meeting.

Membership is free. Members under 18 need a parent or guardian's consent.`,
    ),
  },
  {
    slug: "mot-toi-tap-noi-ba-phut", kind: "cau-chuyen", date: day(35), cover: img("news-story"),
    title: i("Một tối tập nói ba phút", "An evening of three-minute talks"),
    summary: i("Câu chuyện minh hoạ về một bạn từng xin đổi chỗ để khỏi phải phát biểu.", "An illustrative story about someone who used to swap seats to avoid speaking."),
    body: i(
      `*Đây là câu chuyện minh hoạ cách trình bày mục “Câu chuyện thành viên”, không phải nhân vật có thật.*

Buổi đầu tiên, bạn ấy ngồi hàng cuối và hỏi xem có thể chỉ tới nghe không. Trưởng nhóm nói được.

Buổi thứ ba, bạn nhận việc bấm giờ. Buổi thứ năm, bạn đọc phần góp ý thay cho cả nhóm. Buổi thứ bảy, bạn bước lên và nói về cách pha một cốc trà đá, hết hai phút mười giây.

Không ai nhớ bạn đã vấp ở đâu. Mọi người nhớ rằng tối đó ai cũng khát nước.`,
      `*This is an illustrative story showing how the “Member stories” section looks. The person is not real.*

At the first session they sat in the back row and asked if it was fine just to listen. The team lead said yes.

By the seventh session they walked up and talked about making iced tea, for two minutes and ten seconds.`,
    ),
  },
];
