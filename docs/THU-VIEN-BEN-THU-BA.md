# Thư viện bên thứ ba

Các gói dùng trực tiếp. Danh sách đầy đủ kèm phiên bản nằm trong `package-lock.json`.

| Gói | Giấy phép | Dùng để |
|---|---|---|
| next, react, react-dom | MIT | Web |
| tailwindcss, tailwind-merge, clsx | MIT | Giao diện |
| lucide-react | ISC | Biểu tượng |
| react-hook-form, @hookform/resolvers | MIT | Form liên hệ |
| marked | MIT | Hiển thị Markdown |
| pdfjs-dist | Apache-2.0 | Chuyển PDF thành ảnh trong trang quản trị |
| qrcode | MIT | Mã QR điểm danh |
| @nestjs/* , rxjs, reflect-metadata | MIT, Apache-2.0 | API |
| mongoose | MIT | Truy cập MongoDB |
| zod | MIT | Kiểm tra dữ liệu |
| jsonwebtoken | MIT | Phiên đăng nhập, link ký |
| bcryptjs | BSD-3-Clause | Băm mật khẩu |
| nodemailer | MIT-0 | Gửi email qua SMTP |
| exceljs | MIT | Xuất Excel |
| @aws-sdk/client-s3 | Apache-2.0 | Lưu tệp trên R2 |
| mongodb-memory-server, typescript, @nestjs/cli | MIT, Apache-2.0 | Chỉ dùng khi phát triển |

- Phông chữ Be Vietnam Pro và Lora: SIL Open Font License.
- Có 14 gói gián tiếp theo LGPL-3.0 (thư viện xử lý ảnh libvips đi kèm Next.js), dùng nguyên bản, không sửa.
- `unzipper` và `uuid` được ép lên bản đã vá lỗi trong `package.json` gốc (`overrides`), vì `exceljs` còn khai báo bản cũ.
- `npm audit --omit=dev` ngày 26/12/2026: 0 lỗ hổng.
