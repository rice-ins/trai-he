# Cấu trúc dữ liệu

MongoDB, khai báo trong [`api/src/db/schemas.ts`](../api/src/db/schemas.ts). SRS đề xuất PostgreSQL; dự án chọn MongoDB cho đồng bộ với backend sẵn có của đơn vị.

Quy ước: tên trường `snake_case`; chữ song ngữ lưu `{vi, en}`; ngày không có giờ lưu chuỗi `YYYY-MM-DD`; thời điểm lưu UTC, hiển thị theo giờ Việt Nam.

| Bảng trong SRS | Collection | Nội dung chính |
|---|---|---|
| users | `users` | Email, mật khẩu băm bcrypt, lúc xác thực email, trạng thái tài khoản |
| — | `password_tokens`, `login_codes` | Link đặt mật khẩu, mã 6 số; chỉ lưu mã băm, tự xoá khi hết hạn |
| roles, user_roles | `role_assignments` | Vai trò theo phạm vi: toàn hệ thống, một CLB, một dự án |
| member_profiles | `member_profiles` | Mã `LUYT-2026-0001`, thông tin cá nhân, cài đặt chia sẻ hồ sơ |
| guardians | `guardians` | Phụ huynh, thời điểm đồng ý |
| clubs, club_memberships | `clubs`, `club_memberships` | Mỗi người – mỗi CLB một dòng |
| projects, project_members | `projects`, `project_members` | Mã `DA-…`; kế hoạch hoạt động dùng chung bảng, mã `KH-…` |
| tasks, task_updates | `tasks`, `task_updates` | "Quá hạn" tính khi đọc, không lưu |
| events | `events` | Mã `SK-…`; `taken` là số chỗ đang giữ |
| event_registrations, attendance | `event_registrations` | Đăng ký, điểm danh, khảo sát nằm cùng một dòng |
| portfolio_items, evidence_files | `portfolio_items` | Minh chứng nằm trong từng mục |
| certificates | `portfolio_items` | Nhóm `certificates` |
| verification_records, lịch sử duyệt | `approval_records` | Dùng chung cho thành viên, dự án, sự kiện, hồ sơ; chỉ ghi thêm |
| books, library_categories, book_reviews | `library_items`, `library_categories`, `book_reviews`, `book_loans` | `copies_out` là số bản đang được giữ |
| advisors | `advisors` | Hồ sơ cố vấn hiện công khai |
| sponsor_profiles | `entries` (mục `sponsor`) | Hồ sơ bảo trợ RIVA |
| sponsor_reviews | `projects.riva_status`, `approval_records` | Kết quả và lịch sử RIVA xem xét |
| — | `brand_requests` | Xin dùng tên, logo RIVA |
| content_pages, translations, partners, tin tức | `entries` | Nội dung web theo [`clb.ts`](../shared/src/blueprints/clb.ts) |
| notifications, audit_logs | `notifications`, `audit_logs` | Thông báo, nhật ký hệ thống |
| — | `submissions`, `counters`, `rate_limits`, `sites`, `site_members` | Form gửi về, bộ đếm mã, giới hạn tần suất, cấu hình site |

## Ràng buộc quan trọng

- Duy nhất: email; mã thành viên, CLB, dự án, sự kiện; (người, CLB); (người, dự án); (người, sự kiện); (người, sách) với lượt mượn đang mở và với đánh giá.
- Sức chứa sự kiện và số bản sách tăng giảm bằng một lệnh cập nhật có điều kiện, nên nhiều người bấm cùng lúc cũng không vượt.
- Bản ghi đã phát sinh nghiệp vụ không bị xoá hẳn: CLB chuyển "Ngừng hoạt động", sách được cất, dự án và sự kiện chuyển "Hủy". Ngoại lệ: cố vấn bị xoá hẳn (nhật ký vẫn ghi).
