// Đợt 4: sự kiện (sức chứa TC11, điểm danh QR TC12, khảo sát) và Thư viện mở.
export async function run({ call, check, person, unread, pdf, T, clubList, CRON }) {
  const A = clubList[0];
  const LIB = clubList.find((c) => c.club_code === "CLUB03");
  const lead = await person("e-lead@x.vn", "Trần Chủ Nhiệm", [A.id], [["club_leader", "club", A.id]]);
  const other = await person("e-other@x.vn", "Lê Khác", [LIB.id], [["club_leader", "club", LIB.id]]);
  const m = [];
  for (let i = 0; i < 8; i++) m.push(await person(`e-m${i}@x.vn`, `Nguyễn Thành Viên ${i}`, [A.id]));
  const web = (ip) => ({ "x-web-secret": "web-secret", "x-client-ip": ip });
  const at = (h) => new Date(Date.now() + h * 3600_000 + 7 * 3600_000).toISOString().slice(0, 16);
  const ev = (over = {}) => ({ name_vi: "Workshop vẽ", name_en: "Drawing workshop", type: "workshop", club_id: A.id, owner_id: m[0].id, starts_at: at(24), ends_at: at(27), format: "offline", location: "Phòng A2", capacity: 3, audience: "members", content_vi: "Nội dung", ...over });
  const act = (token, id, action, comment) => call(token, "POST", `/api/events/${id}/transition`, { action, comment });

  // --- tạo, quyền, duyệt
  let r = await call(lead.token, "GET", `/api/events/options?club=${A.id}`);
  check("Form sự kiện: chỉ CLB mình, có người của CLB", r.json.clubs.length === 1 && r.json.people.length === 9, r.json);
  check("Thành viên tạo sự kiện → 403", (await call(m[1].token, "POST", "/api/events", ev())).status === 403);
  check("Chủ nhiệm tạo sự kiện cho CLB khác → 403", (await call(lead.token, "POST", "/api/events", ev({ club_id: LIB.id }))).status === 403);
  check("Kết thúc trước bắt đầu → 400", (await call(lead.token, "POST", "/api/events", ev({ ends_at: at(1) }))).status === 400);
  check("Trực tiếp mà thiếu địa điểm → 400", (await call(lead.token, "POST", "/api/events", ev({ location: "" }))).status === 400);
  check("Link phòng họp không phải http(s) → 400", (await call(lead.token, "POST", "/api/events", ev({ meeting_url: "javascript:alert(1)" }))).status === 400);
  r = await call(lead.token, "POST", "/api/events", ev());
  const E = r.json.id;
  const code = r.json.event_code;
  check("Tạo sự kiện nháp, mã tự sinh", r.status === 201 && /^SK-\d{4}-0001$/.test(code), r.json);
  check("Nháp không hiện công khai", (await call(null, "GET", "/api/v1/events")).json.length === 0 && (await call(null, "GET", `/api/v1/events/${code}`)).status === 404);
  check("Chủ nhiệm CLB khác không thấy sự kiện", (await call(other.token, "GET", "/api/events")).json.items.length === 0 && (await call(other.token, "GET", `/api/events/${E}`)).status === 404);
  check("Người phụ trách vào được khu quản trị và mở được sự kiện của mình", (await call(m[0].token, "GET", "/api/auth/me")).json.staff === true && (await call(m[0].token, "GET", `/api/events/${E}`)).status === 200);
  check("Thành viên khác không mở được trang quản lý sự kiện", (await call(m[1].token, "GET", `/api/events/${E}`)).status === 404);
  await act(lead.token, E, "submit");
  check("Chủ nhiệm không tự duyệt → 403", (await act(lead.token, E, "approve")).status === 403);
  check("Trả lại thiếu lý do → 400", (await act(T.board, E, "return")).status === 400);
  check("Ban điều hành duyệt, thành viên CLB được báo", (await act(T.board, E, "approve")).json.status === "approved" && (await unread(m[3], "event.new")) === 1);
  r = await call(null, "GET", `/api/v1/events/${code.toLowerCase()}`);
  check("Sự kiện hiện công khai, còn 3 chỗ, không lộ link họp", r.status === 200 && r.json.left === 3 && r.json.block === "" && !("meeting_url" in r.json), r.json);

  // --- TC11: 8 người đăng ký cùng lúc, chỉ 3 chỗ
  const reg = (p) => call(p.token, "POST", `/api/me/events/${code}/register`);
  const rs = await Promise.all(m.map(reg));
  const won = m.filter((_, i) => rs[i].status === 201);
  check("TC11 8 người bấm đăng ký cùng lúc, 3 chỗ → đúng 3 người được", won.length === 3 && rs.filter((x) => x.status === 400 && x.json.code === "full").length === 5, rs.map((x) => [x.status, x.json.code]));
  check("TC11 Trang công khai báo hết chỗ", (await call(null, "GET", `/api/v1/events/${code}`)).json.block === "full");
  check("Đăng ký 2 lần → báo đã đăng ký", (await reg(won[0])).json.code === "already" && (await call(null, "GET", `/api/v1/events/${code}`)).json.left === 0);
  check("Người đăng ký nhận xác nhận", (await unread(won[0], "event.reg_confirmed")) === 1);
  const lost = m.find((p) => !won.includes(p));
  check("Hủy đăng ký → trả chỗ, người khác vào được", (await call(won[2].token, "DELETE", `/api/me/events/${code}/register`)).status === 200 && (await reg(lost)).status === 201);
  check("Hủy lần nữa → 404, không trả thừa chỗ", (await call(won[2].token, "DELETE", `/api/me/events/${code}/register`)).status === 404 && (await call(null, "GET", `/api/v1/events/${code}`)).json.left === 0);
  check("Giảm sức chứa dưới số đã đăng ký → 400", (await call(lead.token, "PATCH", `/api/events/${E}`, ev({ capacity: 2 }))).status === 400);
  await call(lead.token, "PATCH", `/api/events/${E}`, ev({ capacity: 4 }));
  const dbl = await Promise.all([reg(won[2]), reg(won[2]), reg(won[2])]);
  check("Đăng ký lại, bấm 3 lần liền → chỉ giữ 1 chỗ", dbl.filter((x) => x.status === 201).length === 1 && (await call(lead.token, "GET", `/api/events/${E}`)).json.taken === 4, dbl.map((x) => x.status));
  check("Khách không đăng ký được sự kiện dành cho thành viên", (await call(null, "POST", `/api/v1/events/${code}/register`, { full_name: "Khách A", email: "k@x.vn" }, web("2.2.2.1"))).status === 403);

  // --- TC12: điểm danh QR
  check("Chưa bắt đầu thì chưa có mã QR", (await call(lead.token, "GET", `/api/events/${E}`)).json.checkin_path === "");
  await act(lead.token, E, "start");
  const token = (await call(lead.token, "GET", `/api/events/${E}`)).json.checkin_path.split("/").pop();
  const scan = (p, t = token) => call(p.token, "POST", "/api/me/checkin", { token: t });
  r = await scan(won[0]);
  check("TC12 Quét QR ghi đúng sự kiện", r.status === 200 && r.json.event.event_code === code && r.json.already === false, r.json);
  const detail = (await call(lead.token, "GET", `/api/events/${E}`)).json;
  const present = detail.registrations.filter((x) => x.attended_at);
  check("TC12 Ghi đúng tài khoản đang đăng nhập, hình thức QR", present.length === 1 && present[0].name === `Nguyễn Thành Viên ${m.indexOf(won[0])}` && present[0].checkin_method === "qr", present);
  check("Quét lại không ghi lần 2", (await scan(won[0])).json.already === true);
  const outsider = m.find((p) => !won.includes(p) && p !== lost);
  check("Người chưa đăng ký quét QR → từ chối", (await scan(outsider)).json.code === "notRegistered");
  check("Mã QR giả → 404", (await scan(won[1], "abc.def.ghi")).status === 404);
  check("Chưa đăng nhập quét QR → 401", (await call(null, "POST", "/api/me/checkin", { token })).status === 401);
  const regOf = (p) => detail.registrations.find((x) => x.name === `Nguyễn Thành Viên ${m.indexOf(p)}`).id;
  check("Điểm danh tay", (await call(m[0].token, "POST", `/api/events/${E}/registrations/${regOf(won[1])}/attend`)).status === 200);
  check("Thành viên thường không điểm danh hộ được", (await call(outsider.token, "POST", `/api/events/${E}/registrations/${regOf(lost)}/attend`)).status === 404);

  // --- kết thúc, khảo sát, báo cáo
  check("Khảo sát trước khi kết thúc → 400", (await call(won[0].token, "POST", `/api/me/events/${code}/survey`, { rating: 5 })).status === 400);
  await act(lead.token, E, "finish", "Buổi vẽ thành công");
  check("Kết thúc rồi thì mã QR không dùng được", (await scan(won[2])).json.code === "notOngoing");
  check("Người đã điểm danh gửi khảo sát 1 lần", (await call(won[0].token, "POST", `/api/me/events/${code}/survey`, { rating: 5, comment: "Rất vui" })).status === 201 && (await call(won[0].token, "POST", `/api/me/events/${code}/survey`, { rating: 1 })).status === 400);
  check("Người vắng mặt không gửi khảo sát được", (await call(lost.token, "POST", `/api/me/events/${code}/survey`, { rating: 1 })).status === 400);
  r = await call(lead.token, "GET", `/api/events/${E}`);
  check("Báo cáo sự kiện: số người, điểm trung bình", r.json.survey.average === 5 && r.json.registrations.filter((x) => x.attended_at).length === 2 && r.json.summary === "Buổi vẽ thành công", r.json.survey);
  check("Xuất Excel danh sách; CLB khác không xuất được", (await call(lead.token, "GET", `/api/events/${E}/export.xlsx`)).status === 200 && (await call(other.token, "GET", `/api/events/${E}/export.xlsx`)).status === 404);
  r = await call(won[0].token, "GET", "/api/me/events");
  check("Sự kiện của tôi: đã điểm danh, đã khảo sát", r.json.length === 1 && !!r.json[0].attended_at && r.json[0].surveyed && !r.json[0].can_survey, r.json);

  // --- công chúng, duyệt đăng ký, link họp, hủy, nhắc
  r = await call(lead.token, "POST", "/api/events", ev({ name_vi: "Tọa đàm mở", audience: "public", needs_approval: true, capacity: 2, format: "online", location: "", meeting_url: "https://meet.example.com/abc", starts_at: at(20), ends_at: at(22) }));
  const E2 = r.json.id;
  const code2 = r.json.event_code;
  await act(lead.token, E2, "submit");
  await act(T.board, E2, "approve");
  const guest = (email, h = web("2.2.2.2")) => call(null, "POST", `/api/v1/events/${code2}/register`, { full_name: "Khách Mời", email }, h);
  check("Khách đăng ký không qua server web → 403", (await guest("a@k.vn", {})).status === 403);
  check("Khách email sai → 400", (await guest("sai")).json.code === "email");
  check("Khách đăng ký, chờ duyệt", (await guest("a@k.vn")).json.status === "pending" && (await guest("A@k.vn")).json.code === "already");
  await call(m[1].token, "POST", `/api/me/events/${code2}/register`);
  check("Chờ duyệt cũng giữ chỗ → hết chỗ", (await guest("b@k.vn")).json.code === "full");
  let regs = (await call(lead.token, "GET", `/api/events/${E2}`)).json.registrations;
  check("Từ chối thiếu lý do → 400", (await call(lead.token, "POST", `/api/events/${E2}/registrations/${regs[0].id}/reject`, {})).status === 400);
  await call(lead.token, "POST", `/api/events/${E2}/registrations/${regs[0].id}/reject`, { comment: "Ưu tiên thành viên" });
  check("Từ chối → trả chỗ", (await call(null, "GET", `/api/v1/events/${code2}`)).json.left === 1);
  check("Chưa duyệt thì chưa thấy link họp", (await call(m[1].token, "GET", "/api/me/events")).json.find((x) => x.event_code === code2).meeting_url === "");
  regs = (await call(lead.token, "GET", `/api/events/${E2}`)).json.registrations;
  await call(lead.token, "POST", `/api/events/${E2}/registrations/${regs.find((x) => !x.guest).id}/confirm`);
  check("Được duyệt → thấy link họp", (await call(m[1].token, "GET", "/api/me/events")).json.find((x) => x.event_code === code2).meeting_url === "https://meet.example.com/abc");
  const cron = () => call(null, "POST", "/api/cron/reminders", null, { "x-cron-secret": CRON });
  check("Nhắc sự kiện sắp diễn ra, chỉ 1 lần", (await cron()).json.events === 1 && (await cron()).json.events === 0 && (await unread(m[1], "event.reminder")) === 1);
  await act(lead.token, E2, "cancel", "Diễn giả bận");
  check("Hủy sự kiện → người đăng ký được báo, ẩn khỏi trang công khai", (await unread(m[1], "event.cancel")) === 1 && (await call(null, "GET", `/api/v1/events/${code2}`)).status === 404);

  // ============================================================ thư viện
  const item = (over = {}) => ({ kind: "book", title: "Dế Mèn phiêu lưu ký", authors: "Tô Hoài", topics: "thiếu nhi, văn học", copies_total: 1, intro_vi: "Giới thiệu", ...over });
  check("Thành viên, chủ nhiệm CLB khác không quản lý thư viện → 403", (await call(m[1].token, "GET", "/api/library/items")).status === 403 && (await call(lead.token, "POST", "/api/library/items", item())).status === 403);
  check("Chủ nhiệm CLB Thư viện mở quản lý được; web biết để hiện menu", (await call(other.token, "GET", "/api/library/items")).status === 200 && (await call(other.token, "GET", "/api/auth/me")).json.library === true && (await call(lead.token, "GET", "/api/auth/me")).json.library === false);
  const cat = (await call(other.token, "POST", "/api/library/categories", { name_vi: "Văn học", name_en: "Literature" })).json.id;
  const B = (await call(other.token, "POST", "/api/library/items", item({ category_id: cat }))).json.id;
  check("Tìm không dấu theo tên, tác giả, chủ đề", (await call(null, "GET", "/api/v1/library?q=de+men")).json.total === 1 && (await call(null, "GET", "/api/v1/library?q=to+hoai")).json.total === 1 && (await call(null, "GET", "/api/v1/library?q=phieu+to+de")).json.total === 1 && (await call(null, "GET", `/api/v1/library?category=${cat}&kind=book`)).json.total === 1 && (await call(null, "GET", "/api/v1/library?q=khong+co")).json.total === 0);
  check("Thể loại đang dùng thì không xoá được", (await call(other.token, "DELETE", `/api/library/categories/${cat}`)).status === 400);

  // mượn trả
  const borrow = (p) => call(p.token, "POST", `/api/me/library/items/${B}/borrow`);
  const bs = await Promise.all(m.slice(0, 5).map(borrow));
  const got = m[bs.findIndex((x) => x.status === 201)];
  check("5 người mượn cùng lúc cuốn chỉ có 1 bản → đúng 1 người", bs.filter((x) => x.status === 201).length === 1 && bs.filter((x) => x.json.code === "noCopies").length === 4, bs.map((x) => x.status));
  let loans = (await call(other.token, "GET", "/api/library/loans?status=requested")).json;
  check("Giao sách, có hạn trả", (await call(other.token, "POST", `/api/library/loans/${loans[0].id}/lend`, {})).status === 200 && (await call(got.token, "GET", "/api/me/library/loans")).json[0].due_date > "2026", loans);
  check("Đang mượn thì không tự hủy được", (await call(got.token, "DELETE", `/api/me/library/loans/${loans[0].id}`)).status === 404);
  check("Còn bản cho mượn thì không cất sách, không giảm số bản", (await call(other.token, "DELETE", `/api/library/items/${B}`)).status === 400 && (await call(other.token, "PATCH", `/api/library/items/${B}`, item({ copies_total: 0 }))).status === 400);
  await call(other.token, "POST", `/api/library/loans/${loans[0].id}/return`);
  check("Trả sách → còn bản để mượn; trả 2 lần → 400", (await call(null, "GET", `/api/v1/library/${B}`)).json.copies_left === 1 && (await call(other.token, "POST", `/api/library/loans/${loans[0].id}/return`)).status === 400);
  await borrow(m[5]);
  loans = (await call(m[5].token, "GET", "/api/me/library/loans")).json;
  check("Người khác không hủy được yêu cầu của mình; mình hủy thì trả bản", (await call(m[6].token, "DELETE", `/api/me/library/loans/${loans[0].id}`)).status === 404 && (await call(m[5].token, "DELETE", `/api/me/library/loans/${loans[0].id}`)).status === 200 && (await call(null, "GET", `/api/v1/library/${B}`)).json.copies_left === 1);

  // đánh giá có duyệt
  check("Đánh giá quá ngắn → 400", (await call(m[1].token, "POST", `/api/me/library/items/${B}/review`, { rating: 5, body: "Hay" })).json.code === "reviewBody");
  await call(m[1].token, "POST", `/api/me/library/items/${B}/review`, { rating: 4, body: "Cuốn sách rất cuốn hút với học sinh" });
  check("Đánh giá chưa duyệt không hiện công khai", (await call(null, "GET", `/api/v1/library/${B}`)).json.reviews.length === 0);
  const rv = (await call(other.token, "GET", "/api/library/reviews?status=pending")).json[0];
  await call(other.token, "POST", `/api/library/reviews/${rv.id}/approve`);
  r = await call(null, "GET", `/api/v1/library/${B}`);
  check("Duyệt rồi thì hiện, chỉ tên gọi, có điểm trung bình", r.json.reviews.length === 1 && r.json.reviews[0].name === "1" && r.json.rating.average === 4, r.json.reviews);
  await call(m[1].token, "POST", `/api/me/library/items/${B}/review`, { rating: 5, body: "Sửa lại đánh giá của tôi cho đầy đủ hơn" });
  check("Sửa đánh giá → phải duyệt lại", (await call(null, "GET", `/api/v1/library/${B}`)).json.reviews.length === 0);

  // tài liệu số và quyền chia sẻ
  const D = (await call(other.token, "POST", "/api/library/items", item({ kind: "document", title: "Sổ tay nghiên cứu", copies_total: 0 }))).json.id;
  check("Chưa khai quyền chia sẻ thì không tải tệp lên được", (await call(other.token, "POST", `/api/library/items/${D}/file`, pdf())).status === 400);
  await call(other.token, "PATCH", `/api/library/items/${D}`, item({ kind: "document", title: "Sổ tay nghiên cứu", copies_total: 0, rights: "own_work", rights_note: "CLB biên soạn 2026" }));
  check("Khai quyền và nguồn rồi thì tải lên được", (await call(other.token, "POST", `/api/library/items/${D}/file`, pdf("so-tay.pdf"))).status === 201);
  check("Đang có tệp thì không đổi về 'không chia sẻ'", (await call(other.token, "PATCH", `/api/library/items/${D}`, item({ kind: "document", copies_total: 0 }))).status === 400);
  r = await call(null, "GET", `/api/v1/library/${D}`);
  check("Khách thấy có tài liệu nhưng không có link tải", r.json.has_file && r.json.file_url === "" && r.json.file_name === "so-tay.pdf", r.json);
  r = await call(m[1].token, "GET", `/api/me/library/items/${D}`);
  check("Thành viên có link tải, tải được", r.json.file_url.startsWith("/files/docs/") && (await call(null, "GET", r.json.file_url)).status === 200, r.json);
  await call(other.token, "PATCH", `/api/library/items/${B}`, item({ published: false }));
  check("Ẩn sách → không hiện công khai", (await call(null, "GET", `/api/v1/library/${B}`)).status === 404 && (await call(m[1].token, "GET", `/api/me/library/items/${B}`)).status === 404);
}
