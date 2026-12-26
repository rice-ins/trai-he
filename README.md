# Light Up Your Talent Future

Website và nền tảng quản trị Câu lạc bộ Thắp sáng Tài năng Trẻ (đơn vị bảo trợ: RIVA).
Một repo gồm 3 phần:

| Thư mục | Là gì |
|---|---|
| `web/` | Next.js 16: website công khai song ngữ (`/vi`, `/en`), khu quản trị (`/admin`) |
| `api/` | NestJS 11 + MongoDB: dữ liệu, đăng nhập, phân quyền, file, email. Mọi kiểm tra quyền nằm ở đây |
| `shared/` | Code dùng chung của web và api: blueprint nội dung, vai trò, nhãn song ngữ |

## Chạy trên máy

Cần Node 22 trở lên. Không cần cài MongoDB.

```bash
npm install
cp api/.env.example api/.env.local     # điền JWT_SECRET, WEB_SECRET
cp web/.env.example web/.env.local     # điền WEB_SECRET (cùng giá trị), REVALIDATE_SECRET (lệnh seed in ra)

npm run dev:db                         # cửa sổ 1: MongoDB cho máy lập trình (dữ liệu ở api/.data)
npm run seed -- <email> <mật-khẩu>     # lần đầu: tạo site, Super Admin, 6 CLB
npm run dev:api                        # cửa sổ 2: API ở http://localhost:4000
npm run dev:web                        # cửa sổ 3: web ở http://localhost:3000
```

Muốn thử nhiều vai trò: `node --env-file=.env.local scripts/dev-people.mjs` (chạy trong `api/`) tạo tài khoản mẫu chủ nhiệm, trưởng dự án, thành viên, Đại diện RIVA. Chỉ chạy được với MongoDB trên máy.

Sửa code trong `shared/` thì chạy thêm `npm run dev:shared` để tự build lại.

## Kiểm tra trước khi mở PR

```bash
npm run typecheck   # shared + api + web
npm test            # chạy API thật trên MongoDB tạm, các phần chạy song song (1 phần: node scripts/run-tests.mjs dot4 trong api/)
npm run build
```

## Tài liệu

- [Cài đặt, triển khai, sao lưu](docs/TRIEN-KHAI.md)
- [API](docs/API.md) · [Cấu trúc dữ liệu](docs/CO-SO-DU-LIEU.md) · [Thư viện bên thứ ba](docs/THU-VIEN-BEN-THU-BA.md)
- [Kiểm thử và nghiệm thu](docs/KIEM-THU.md)
- Hướng dẫn sử dụng: [Super Admin, Ban điều hành](docs/HDSD-SUPER-ADMIN.md) · [Chủ nhiệm](docs/HDSD-CHU-NHIEM.md) · [Đại diện RIVA](docs/HDSD-RIVA.md) · [Thành viên](docs/HDSD-THANH-VIEN.md)

## Tiến độ theo đợt

- [x] Đợt 0: khung dự án, đăng nhập, phân quyền nền, CMS song ngữ, 6 CLB, trang chủ khung
- [x] Đợt 1: website công khai (giới thiệu, CLB, tin tức, đối tác & bảo trợ, liên hệ), quản trị thông tin CLB
- [x] Đợt 2: đăng ký thành viên, xác thực email, duyệt tham gia CLB, thông báo, quản lý thành viên, phân quyền, nhật ký
- [x] Đợt 3: quản trị CLB theo chủ nhiệm, dự án, kế hoạch, nhiệm vụ, quy trình RIVA xem xét, nhắc hạn
- [x] Đợt 4: sự kiện (duyệt, sức chứa, QR điểm danh, khảo sát), thư viện mở (mượn trả, tài liệu số, đánh giá)
- [x] Đợt 5: hồ sơ năng lực, minh chứng, chia sẻ và bản in, phân hệ RIVA, báo cáo
- [x] Đợt 6: chính sách riêng tư, báo cáo nội dung, đặt lại mật khẩu song ngữ, bảo mật, kiểm thử TC01–TC15, tài liệu bàn giao
- [ ] Triển khai thật: cần tài khoản Atlas, R2, Resend, Render, Vercel và tên miền
