# Kiểm thử và nghiệm thu

Ngày chạy gần nhất: 26/12/2026, trên máy lập trình, với dữ liệu mẫu.

## Cách chạy lại

`npm test` ở thư mục gốc: chạy API thật trên MongoDB tạm, không đụng dữ liệu thật. Kết quả: **353 mục đạt, 0 lỗi**.

Ngoài ra đã điều khiển trình duyệt Edge đi hết các luồng với các vai trò Super Admin, chủ nhiệm, trưởng dự án, thành viên, Đại diện RIVA và khách: dự án và nhiệm vụ, sự kiện và điểm danh, thư viện, hồ sơ năng lực, RIVA và báo cáo, tài khoản và báo cáo nội dung. Các trang công khai và khu thành viên được mở ở cả hai ngôn ngữ, ở bề ngang 390, 768 và 1366 px, không trang nào tràn ngang.

## 15 tình huống bắt buộc (SRS 8.2)

| Mã | Tình huống | Kết quả | Nằm ở |
|---|---|---|---|
| TC01 | Đăng ký bằng email mới | Đạt | `test-clb.mjs` |
| TC02 | Đăng ký email đã tồn tại | Đạt | `test-clb.mjs` |
| TC03 | Chọn 2 CLB | Đạt | `test-clb.mjs` |
| TC04 | Truy cập dữ liệu người khác | Đạt | `test-clb.mjs`, `test-dot5.mjs` |
| TC05 | Chủ nhiệm xem CLB khác | Đạt | `test-clb.mjs`, `test-dot3.mjs` |
| TC06 | Tự xác nhận hồ sơ | Đạt | `test-dot5.mjs` |
| TC07 | Hồ sơ thiếu minh chứng | Đạt | `test-dot5.mjs` |
| TC08 | Từ chối minh chứng | Đạt | `test-dot5.mjs` |
| TC09 | Dự án cần RIVA | Đạt | `test-dot3.mjs` |
| TC10 | Dự án không cần RIVA | Đạt | `test-dot3.mjs` |
| TC11 | Sự kiện hết chỗ | Đạt: 8 người đăng ký cùng lúc cho 3 chỗ, đúng 3 người được | `test-dot4.mjs` |
| TC12 | Điểm danh QR | Đạt | `test-dot4.mjs` và trình duyệt |
| TC13 | Chuyển ngôn ngữ | Đạt: giao diện tiếng Anh không còn chữ tiếng Việt, trừ nội dung người dùng nhập | Trình duyệt |
| TC14 | Tải tệp riêng tư khi không có quyền | Đạt | `test-dot5.mjs` |
| TC15 | Xuất báo cáo đúng bộ lọc | Đạt | `test-clb.mjs`, `test-dot5.mjs` |

## 16 mục nghiệm thu (SRS 8.1)

| Mục | Trạng thái | Ghi chú |
|---|---|---|
| Website | Xong | Nội dung thật và logo chưa có |
| Song ngữ | Xong ở website và khu thành viên | **Khu quản trị chỉ có tiếng Việt** |
| Đăng ký | Xong | |
| Thành viên | Xong | |
| Phân quyền | Xong | |
| Quản lý CLB | Xong | |
| Quản lý dự án | Xong | |
| Nhiệm vụ | Xong | |
| Sự kiện | Xong | |
| Thư viện | Xong | |
| Hồ sơ năng lực | Xong | |
| Minh chứng | Xong | |
| RIVA | Xong | |
| Thông báo | Xong trong hệ thống | Email mới kiểm tra nội dung trong log, **chưa gửi thật** |
| Báo cáo | Xong | PDF xuất qua cửa sổ in của trình duyệt |
| Bảo mật | Xong phần mềm | **Sao lưu chưa diễn tập** vì chưa có hệ thống thật |

## Chưa kiểm tra được

- Gửi email thật, lưu tệp trên R2, chạy trên Vercel, Render, Atlas: chưa có tài khoản.
- Safari và Firefox: mới thử trên Edge (cùng nhân với Chrome).
- Thời gian tải trang 3 giây (NFR03): cần đo trên hệ thống thật.
- Quét virus tệp tải lên: hệ thống không có. Hiện kiểm tra đuôi, kiểu tệp và vài byte đầu.
- Tính pháp lý của chính sách quyền riêng tư và quy trình lấy đồng ý của phụ huynh: cần người có chuyên môn rà soát.
