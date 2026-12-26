# Cài đặt, triển khai, sao lưu

Dành cho người vận hành kỹ thuật. Chạy trên máy lập trình: xem [README](../README.md).

## 1. Các dịch vụ cần có

| Phần | Dịch vụ dự kiến | Ghi chú |
|---|---|---|
| Web (`web/`) | Vercel | Root Directory: `web` |
| API (`api/`) | Render | Không đặt trên Vercel: Vercel giới hạn 4,5 MB mỗi yêu cầu, hệ thống nhận tệp tới 20 MB |
| Cơ sở dữ liệu | MongoDB Atlas | Bật sao lưu tự động (gói M10 trở lên) hoặc sao lưu bằng tay như mục 6 |
| Tệp | Cloudflare R2, một bucket **riêng tư** | Thiếu cấu hình R2 thì tệp lưu trong MongoDB |
| Email | Resend | Cần xác minh tên miền gửi |
| Hẹn giờ | cron-job.org hoặc tương đương | Gọi nhắc hạn mỗi ngày |

## 2. Triển khai API trước

1. Tạo cụm Atlas và người dùng cơ sở dữ liệu riêng cho hệ thống này. Chuỗi kết nối phải có tên cơ sở dữ liệu: `...mongodb.net/clb?...`.
2. Render → New → **Blueprint** → chọn repo này. Render đọc [`render.yaml`](../render.yaml), tự sinh các khoá và chỉ hỏi 3 biến: `MONGODB_URI`, `APP_URL` (địa chỉ web), `ADMIN_EMAIL` (email Super Admin).
3. Lần chạy đầu, API tự tạo Super Admin, 6 câu lạc bộ và nội dung ban đầu. Mật khẩu Super Admin là `ADMIN_PASSWORD` trong trang Environment của dịch vụ; đăng nhập xong nên đổi mật khẩu. Những lần chạy sau bỏ qua bước này, đổi `ADMIN_PASSWORD` trên Render không đổi mật khẩu đã tạo.
4. Thêm khi có: `RESEND_API_KEY`, `MAIL_FROM`, `R2_*` (xem [`api/.env.example`](../api/.env.example)).

Quên mật khẩu Super Admin mà chưa có email: chạy `npm run seed -- <email> <mật khẩu mới>` trên máy, với `MONGODB_URI` trỏ tới Atlas.

## 3. Triển khai web

1. Tạo dự án Vercel, Root Directory `web`, giữ bật "Include source files outside of the Root Directory". Lệnh build mặc định tự build `shared/` trước. Người merge vào `main` phải là tài khoản GitHub thuộc nhóm Vercel, nếu không bản deploy bị chặn.
2. Điền biến theo [`web/.env.example`](../web/.env.example): `BACKEND_URL` (địa chỉ API), `WEB_SECRET` và `REVALIDATE_SECRET` (chép từ trang Environment trên Render), `NEXT_PUBLIC_SITE_URL`, `SITE_SLUG=clb`.
3. Đăng nhập `/admin` → Website → Cài đặt site: điền địa chỉ web và địa chỉ làm mới `https://<tên miền>/api/revalidate`, bấm thử.

### Chỉ đưa web lên trước (chưa có API)

Không điền `BACKEND_URL` thì web tự chạy ở **chế độ xem thử**: hiện nội dung và ảnh minh hoạ, có dải báo ở đầu trang, không cho máy tìm kiếm lưu; đăng ký, đăng nhập và gửi form báo "bản xem thử". Điền `BACKEND_URL` rồi deploy lại là tự chuyển sang dữ liệu thật. Muốn ép bật hoặc tắt: `DEMO_CONTENT=1` hoặc `0`. Nguồn ảnh: [ANH-MINH-HOA.md](ANH-MINH-HOA.md).

## 4. Nhắc hạn hằng ngày

Hẹn mỗi ngày một lần (vd 7 giờ sáng): `POST https://<API>/api/cron/reminders`, header `x-cron-secret: <CRON_SECRET>`.
Hệ thống nhắc nhiệm vụ sắp hoặc quá hạn, sự kiện sắp diễn ra, sách đến hạn trả. Gọi thừa cũng không gửi trùng trong ngày.

## 5. Giám sát

- Dịch vụ giám sát gọi `GET /api/health`: 200 là API và MongoDB đều chạy, 503 là mất kết nối cơ sở dữ liệu.
- Log lỗi của API xem ở Render, của web ở Vercel. Chưa gắn dịch vụ gom lỗi như Sentry.

Khi có sự cố: xem `/api/health` → log API → log web. API chết thì khởi động lại dịch vụ; bản mới gây lỗi thì dùng nút quay về bản trước của Render / Vercel; dữ liệu hỏng thì khôi phục theo mục 6.

## 6. Sao lưu và phục hồi

Cần sao lưu hai nơi: MongoDB (mọi dữ liệu) và R2 (tệp).

```bash
# sao lưu (cần cài MongoDB Database Tools)
mongodump --uri "<MONGODB_URI>" --gzip --archive=clb-2027-01-01.gz
# phục hồi vào một cơ sở dữ liệu MỚI để kiểm tra trước, rồi mới đổi MONGODB_URI của API sang đó
mongorestore --uri "<MONGODB_URI mới>" --gzip --archive=clb-2027-01-01.gz
# tệp trên R2
rclone sync r2:<bucket> <nơi lưu dự phòng>
```

- Tần suất đề nghị: cơ sở dữ liệu mỗi ngày, tệp mỗi tuần, giữ ít nhất 30 ngày, cất ở nơi khác với tài khoản đang chạy.
- **Quy trình này chưa được diễn tập trên hệ thống thật.** Trước khi vận hành chính thức cần phục hồi thử một lần và ghi lại thời gian mất bao lâu.

## 7. Bảo mật khi vận hành

- Không đưa tệp `.env` lên git. Lộ khoá nào thì đổi khoá đó; đổi `JWT_SECRET` làm mọi người phải đăng nhập lại.
- Tệp tải lên được kiểm tra đuôi, kiểu và vài byte đầu, và không bao giờ chạy trên trang. Hệ thống **không** quét virus; nếu cần, gắn thêm dịch vụ quét cho bucket R2.
- Chạy `npm audit --omit=dev` mỗi lần nâng cấp.
