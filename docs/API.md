# Tài liệu API

- Địa chỉ gốc: địa chỉ dịch vụ API. Dữ liệu vào và ra là JSON, trừ chỗ tải tệp (`multipart/form-data`, trường `file`).
- Đăng nhập: `POST /api/auth/login` trả `token`; các lời gọi sau gửi `Authorization: Bearer <token>`. Web giữ token trong cookie httpOnly.
- Mọi quyền kiểm tra ở API. Bản ghi ngoài phạm vi trả **404** (không cho biết có tồn tại hay không); thiếu vai trò trả **403**; dữ liệu sai trả **400** kèm `message` tiếng Việt và, ở phần dành cho thành viên, `code` để web hiện đúng ngôn ngữ; quá tần suất trả **429**.

## Công khai (không cần đăng nhập)

| Lời gọi | Việc |
|---|---|
| `GET /api/health` | Kiểm tra sống |
| `GET /api/v1/sites/clb/content` | Nội dung website |
| `POST /api/v1/sites/clb/forms/:form` | Gửi form `contact` hoặc `report` |
| `GET /api/v1/clubs`, `/:slug` | Câu lạc bộ, ban chủ nhiệm |
| `GET /api/v1/projects?club=&status=`, `/:code` | Dự án công khai đã duyệt |
| `GET /api/v1/events?club=`, `/:code` | Sự kiện |
| `POST /api/v1/events/:code/register` | Khách đăng ký; cần header `x-web-secret` |
| `GET /api/v1/library?q=&kind=&category=&topic=&author=&page=`, `/:id` | Thư viện mở |
| `GET /api/v1/advisors` | Cố vấn được hiện công khai |
| `GET /api/v1/portfolio/:token` | Hồ sơ năng lực qua link chia sẻ |
| `GET /files/media/:id/:name` | Ảnh nội dung web |
| `GET /files/docs/:token` | Tệp riêng tư, link ký có hạn 5 phút |

## Tài khoản

| Lời gọi | Việc |
|---|---|
| `POST /api/auth/register`, `/verify-email`, `/resend-code` | Đăng ký, xác thực email bằng mã 6 số |
| `POST /api/auth/login`, `/forgot`, `/set-password`, `/change-password` | Đăng nhập, mật khẩu |
| `GET /api/auth/me` | Người đang đăng nhập và vai trò |

## Thành viên (`/api/me/...`, luôn theo tài khoản đang đăng nhập)

| Lời gọi | Việc |
|---|---|
| `GET /api/me`; `PUT profile`, `guardian`; `POST avatar` | Hồ sơ, phụ huynh, ảnh đại diện |
| `GET clubs-open`; `POST memberships`; `POST memberships/:id/(resubmit\|leave\|reapply)` | Tham gia câu lạc bộ |
| `GET notifications`; `POST notifications/read` | Thông báo |
| `GET projects`, `tasks` | Dự án, nhiệm vụ của tôi |
| `GET events`, `events/:code`; `POST` hoặc `DELETE events/:code/register`; `POST events/:code/survey` | Sự kiện |
| `POST checkin` `{token}` | Điểm danh bằng mã QR |
| `GET library/loans`, `library/items/:id`; `POST library/items/:id/(borrow\|review)`; `DELETE library/loans/:id` | Thư viện |
| `GET`, `POST portfolio`; `PUT`, `DELETE portfolio/:id`; `POST portfolio/:id/(declare\|submit\|withdraw)` | Hồ sơ năng lực |
| `POST portfolio/:id/evidence`; `DELETE portfolio/:id/evidence/:eid`; `POST portfolio/:id/visibility`; `POST portfolio/share` | Minh chứng, công khai, chia sẻ |

## Quản trị

| Nhóm | Lời gọi | Ai dùng được |
|---|---|---|
| Thành viên | `/api/members`, `/export.xlsx`, `/:userId`, `/memberships/:id/decision`, `/:userId/memberships`, `/:userId/lock` | Ban điều hành; ban chủ nhiệm trong CLB mình (khoá tài khoản và sửa hồ sơ: chỉ Ban điều hành) |
| Câu lạc bộ | `/api/clubs`, `/:id`, `/:id/announce` | Như trên (tạo CLB: chỉ Ban điều hành) |
| Vai trò | `/api/roles` | Super Admin; Ban điều hành cấp vai trò trong CLB |
| Dự án | `/api/projects`, `/options`, `/:id`, `/:id/transition`, `/:id/riva-note`, `/:id/candidates`, `/:id/members`, `/:id/files` | Ban điều hành, ban chủ nhiệm, trưởng dự án; cố vấn xem; RIVA với dự án đã gửi RIVA |
| Nhiệm vụ | `/api/projects/:id/tasks`, `/api/tasks`, `/:id`, `/:id/transition`, `/:id/updates`, `/:id/files` | Người quản lý dự án; người thực hiện với nhiệm vụ của mình |
| Sự kiện | `/api/events`, `/options`, `/:id`, `/:id/transition`, `/:id/banner`, `/:id/registrations/:regId/(confirm\|reject\|attend\|absent)`, `/:id/export.xlsx` | Ban điều hành, ban chủ nhiệm, người phụ trách |
| Thư viện | `/api/library/items`, `/categories`, `/reviews`, `/loans` | Ban điều hành; ban chủ nhiệm CLB phụ trách thư viện |
| Minh chứng | `/api/portfolio`, `/:id`, `/:id/comment`, `/:id/transition` | Ban điều hành, ban chủ nhiệm; cố vấn và trưởng dự án chỉ nhận xét |
| RIVA | `/api/riva/sponsor`, `/advisors`, `/brand` | Ban điều hành, Đại diện RIVA; ban chủ nhiệm gửi yêu cầu dùng logo, chỉ RIVA quyết định |
| Báo cáo | `/api/reports?from=&to=&club=`, `/export.xlsx` | Ban điều hành, ban chủ nhiệm, Đại diện RIVA |
| Hệ thống | `/api/admin/dashboard`, `/audit` | Theo phạm vi; nhật ký chỉ Ban điều hành |
| Nội dung web | `/api/sites/...` | Super Admin, Ban điều hành, người được mời sửa nội dung |
| Hẹn giờ | `POST /api/cron/reminders` | Header `x-cron-secret` |

## Bảng chuyển trạng thái

Ai được chuyển từ đâu sang đâu nằm ở một chỗ duy nhất, dùng chung cho API và web:
[`member.ts`](../shared/src/domain/member.ts), [`project.ts`](../shared/src/domain/project.ts), [`event.ts`](../shared/src/domain/event.ts), [`portfolio.ts`](../shared/src/domain/portfolio.ts).
