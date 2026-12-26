// Đợt 3: CLB theo chủ nhiệm, dự án, kế hoạch, nhiệm vụ, RIVA xem xét (TC09, TC10), nhắc hạn. Được gọi từ test-clb.mjs.
export async function testDot3({ call, check, login, db, mk, T, clubList, CRON }) {
  const A = clubList[3].id;
  const B = clubList[4].id;
  const { ObjectId } = await import("mongodb");
  const id = (s) => new ObjectId(s);
  let seq = 0;
  // tạo nhanh 1 tài khoản đã có hồ sơ; clubs = CLB đang hoạt động; roles = [[vai trò, phạm vi, id]]
  const person = async (email, name, clubs = [], roles = []) => {
    const uid = await mk(email);
    await db.collection("member_profiles").insertOne({ user_id: uid, member_code: `LUYT-T-${++seq}`, full_name: name, name_key: name.toLowerCase(), level: "thpt", locale: "vi", created_at: new Date() });
    for (const c of clubs) {
      await db.collection("club_memberships").insertOne({ user_id: uid, club_id: id(c), status: "active", created_at: new Date() });
      await db.collection("role_assignments").insertOne({ user_id: uid, role: "member", scope: "club", scope_id: id(c) });
    }
    for (const [role, scope, sid] of roles) await db.collection("role_assignments").insertOne({ user_id: uid, role, scope, scope_id: sid ? id(sid) : null });
    return { id: String(uid), token: (await login(email)).json.token };
  };
  const lead = await person("d3-leader@x.vn", "Trần Chủ Nhiệm", [A], [["club_leader", "club", A]]);
  const other = await person("d3-other@x.vn", "Lê Chủ Nhiệm Khác", [B], [["club_leader", "club", B]]);
  const s1 = await person("d3-s1@x.vn", "Nguyễn Văn Một", [A]);
  const s2 = await person("d3-s2@x.vn", "Nguyễn Thị Hai", [A]);
  const out = await person("d3-out@x.vn", "Người Ngoài", [B]);
  const riva = await person("d3-riva@x.vn", "Đại diện RIVA", [], [["riva_rep", "global", null]]);
  const unread = async (p, type) => (await call(p.token, "GET", "/api/me/notifications?limit=200")).json.filter((n) => n.type === type).length;

  const body = (over = {}) => ({
    name_vi: "Tủ sách cộng đồng", name_en: "Community bookshelf", club_id: A, lead_id: s1.id, goals: "Xây 3 tủ sách", content: "Quyên góp và sắp xếp sách",
    start_date: "2027-01-10", end_date: "2027-03-30", outputs: "3 tủ sách, 500 cuốn", budget: "5 triệu", visibility: "public", needs_riva_review: false, ...over,
  });

  // --- tạo
  let r = await call(lead.token, "GET", `/api/projects/options?club=${A}`);
  check("Chủ nhiệm: form dự án chỉ có CLB mình và người của CLB đó", r.json.clubs.length === 1 && r.json.clubs[0].id === A && r.json.people.some((p) => p.id === s1.id) && !r.json.people.some((p) => p.id === out.id), r.json);
  check("Thành viên xem tuỳ chọn tạo dự án → 403", (await call(s1.token, "GET", "/api/projects/options")).status === 403);
  check("Thành viên tạo dự án → 403", (await call(s1.token, "POST", "/api/projects", body())).status === 403);
  check("Chủ nhiệm tạo dự án cho CLB khác → 403", (await call(lead.token, "POST", "/api/projects", body({ club_id: B }))).status === 403);
  check("Trưởng dự án không thuộc CLB → 400", (await call(lead.token, "POST", "/api/projects", body({ lead_id: out.id }))).status === 400);
  check("Thiếu mục tiêu → 400", (await call(lead.token, "POST", "/api/projects", body({ goals: "" }))).status === 400);
  check("Ngày kết thúc trước ngày bắt đầu → 400", (await call(lead.token, "POST", "/api/projects", body({ end_date: "2026-01-01" }))).status === 400);
  r = await call(lead.token, "POST", "/api/projects", body());
  const P1 = r.json.id;
  check("Chủ nhiệm tạo đề xuất dự án, mã tự sinh", r.status === 201 && /^DA-\d{4}-0001$/.test(r.json.project_code), r.json);
  r = await call(lead.token, "POST", "/api/projects", body({ name_vi: "Diễn đàn học sinh", needs_riva_review: true, visibility: "internal" }));
  const P2 = r.json.id;
  r = await call(lead.token, "POST", "/api/projects", body({ kind: "plan", name_vi: "Kế hoạch hoạt động quý 1" }));
  check("Kế hoạch hoạt động có mã riêng (KH-…)", /^KH-\d{4}-0001$/.test(r.json.project_code), r.json);

  r = await call(T.board, "POST", "/api/projects", body({ name_vi: "Đề xuất của Ban điều hành", visibility: "internal" }));
  check("Ban điều hành tự lập đề xuất và gửi xem xét được", r.status === 201 && (await call(T.board, "POST", `/api/projects/${r.json.id}/transition`, { action: "submit" })).json.status === "board_review");
  await call(T.board, "POST", `/api/projects/${r.json.id}/transition`, { action: "board_reject", comment: "Thử" });

  // --- phạm vi (TC05)
  check("Chủ nhiệm thấy dự án CLB mình", (await call(lead.token, "GET", "/api/projects")).json.items.length === 4);
  check("TC05 Chủ nhiệm CLB khác không thấy dự án", (await call(other.token, "GET", "/api/projects")).json.items.length === 0 && (await call(other.token, "GET", `/api/projects/${P1}`)).status === 404);
  check("Thành viên ngoài dự án không xem được", (await call(s2.token, "GET", `/api/projects/${P1}`)).status === 404);
  r = await call(s1.token, "GET", `/api/projects/${P1}`);
  check("Trưởng dự án xem được và có quyền gửi xem xét", r.status === 200 && r.json.actions.includes("submit") && r.json.team[0].role === "lead", r.json.actions);
  check("Trưởng dự án được vào khu quản trị (vai trò project_lead)", (await call(s1.token, "GET", "/api/auth/me")).json.staff === true);
  check("Lọc theo loại và từ khoá", (await call(lead.token, "GET", "/api/projects?kind=plan")).json.items.length === 1 && (await call(lead.token, "GET", "/api/projects?q=di%E1%BB%85n")).json.items.length === 1);

  // --- TC10: không cần RIVA
  check("Sửa khi còn nháp", (await call(lead.token, "PATCH", `/api/projects/${P1}`, body({ goals: "Xây 4 tủ sách" }))).status === 200);
  check("Ban điều hành chưa duyệt được bản nháp → 400", (await call(T.board, "POST", `/api/projects/${P1}/transition`, { action: "board_approve" })).status === 400);
  const boardBefore = (await call(T.board, "GET", "/api/me/notifications?limit=200")).json.filter((n) => n.type === "project.submit").length;
  check("Chủ nhiệm gửi Ban điều hành xem xét", (await call(lead.token, "POST", `/api/projects/${P1}/transition`, { action: "submit" })).json.status === "board_review");
  check("Ban điều hành nhận thông báo có đề xuất", (await call(T.board, "GET", "/api/me/notifications?limit=200")).json.filter((n) => n.type === "project.submit").length === boardBefore + 1);
  check("Đã gửi xem xét thì chủ nhiệm không sửa được → 403", (await call(lead.token, "PATCH", `/api/projects/${P1}`, body())).status === 403);
  check("Chủ nhiệm không tự phê duyệt → 403", (await call(lead.token, "POST", `/api/projects/${P1}/transition`, { action: "board_approve" })).status === 403);
  check("Yêu cầu chỉnh sửa thiếu nội dung → 400", (await call(T.board, "POST", `/api/projects/${P1}/transition`, { action: "board_revise" })).status === 400);
  r = await call(T.board, "POST", `/api/projects/${P1}/transition`, { action: "board_approve" });
  check("TC10 Dự án không cần RIVA: Ban điều hành duyệt là xong", r.json.status === "approved" && r.json.riva_status === "none", r.json);
  check("TC10 Dự án không gửi RIVA thì RIVA không thấy", (await call(riva.token, "GET", `/api/projects/${P1}`)).status === 404 && (await call(riva.token, "GET", "/api/projects")).json.items.length === 0);
  check("Chủ nhiệm nhận thông báo đã phê duyệt", (await unread(lead, "project.approved")) === 1);

  // --- TC09: cần RIVA
  await call(lead.token, "POST", `/api/projects/${P2}/transition`, { action: "submit" });
  r = await call(T.board, "POST", `/api/projects/${P2}/transition`, { action: "board_approve" });
  check("TC09 Dự án cần RIVA: chuyển sang 'Gửi RIVA xem xét'", r.json.status === "riva_review" && r.json.riva_status === "pending", r.json);
  check("TC09 Đúng nhóm quyền RIVA nhận thông báo", (await unread(riva, "project.riva_request")) === 1 && (await unread(s2, "project.riva_request")) === 0);
  r = await call(riva.token, "GET", "/api/projects?riva=pending");
  check("TC09 RIVA thấy dự án trong hàng chờ và có nút phản hồi", r.json.items.length === 1 && r.json.items[0].id === P2 && (await call(riva.token, "GET", `/api/projects/${P2}`)).json.actions.join() === "riva_agree,riva_feedback,riva_decline", r.json);
  check("Ban điều hành không thay RIVA quyết định → 403", (await call(T.board, "POST", `/api/projects/${P2}/transition`, { action: "riva_agree" })).status === 403);
  check("RIVA góp ý thiếu nội dung → 400", (await call(riva.token, "POST", `/api/projects/${P2}/transition`, { action: "riva_feedback" })).status === 400);
  r = await call(riva.token, "POST", `/api/projects/${P2}/transition`, { action: "riva_feedback", comment: "Bổ sung phương án an toàn" });
  check("RIVA góp ý chỉnh sửa → trả về CLB", r.json.status === "revision" && r.json.riva_status === "feedback", r.json);
  check("Ban điều hành và chủ nhiệm nhận phản hồi của RIVA", (await unread(lead, "project.riva_feedback")) === 1 && (await call(T.board, "GET", "/api/me/notifications?limit=200")).json.some((n) => n.type === "project.riva_feedback" && n.body.vi.includes("Bổ sung phương án an toàn")));
  await call(lead.token, "POST", `/api/projects/${P2}/transition`, { action: "submit" });
  await call(T.board, "POST", `/api/projects/${P2}/transition`, { action: "board_approve" });
  r = await call(riva.token, "POST", `/api/projects/${P2}/transition`, { action: "riva_agree" });
  check("RIVA đồng ý → dự án được phê duyệt", r.json.status === "approved" && r.json.riva_status === "agreed", r.json);
  check("RIVA ghi đánh giá chất lượng; người khác không ghi được", (await call(riva.token, "POST", `/api/projects/${P2}/riva-note`, { comment: "Kế hoạch tốt" })).status === 200 && (await call(lead.token, "POST", `/api/projects/${P2}/riva-note`, { comment: "x" })).status === 403);
  r = await call(lead.token, "GET", `/api/projects/${P2}`);
  check("Lịch sử xem xét lưu đủ người, trạng thái, nội dung", r.json.history.length >= 7 && r.json.history.some((h) => h.action === "riva_feedback" && h.comment === "Bổ sung phương án an toàn" && h.actor === "Đại diện RIVA") && r.json.riva_comment === "Kế hoạch tốt", r.json.history);

  // --- nhóm dự án
  check("Thêm thành viên CLB vào dự án", (await call(s1.token, "POST", `/api/projects/${P1}/members`, { user_id: s2.id })).status === 201 && (await unread(s2, "project.member_add")) === 1);
  check("Thêm người ngoài CLB → 400", (await call(lead.token, "POST", `/api/projects/${P1}/members`, { user_id: out.id })).status === 400);
  check("Thành viên thường không thêm người → 403", (await call(s2.token, "POST", `/api/projects/${P1}/members`, { user_id: lead.id })).status === 403);
  check("Thành viên thấy dự án mình tham gia", (await call(s2.token, "GET", "/api/me/projects")).json.length === 1 && (await call(out.token, "GET", "/api/me/projects")).json.length === 0);
  check("Không gỡ được trưởng dự án", (await call(lead.token, "DELETE", `/api/projects/${P1}/members/${s1.id}`)).status === 400);

  // --- nhiệm vụ
  const task = (over = {}) => ({ title: "Thu thập sách", assignee_id: s2.id, due_date: "2027-02-01", priority: "high", description: "Mỗi lớp 20 cuốn", ...over });
  const P3 = (await call(lead.token, "POST", "/api/projects", body({ name_vi: "Bản nháp" }))).json.id;
  check("Dự án chưa duyệt thì chưa giao nhiệm vụ → 400", (await call(lead.token, "POST", `/api/projects/${P3}/tasks`, task({ assignee_id: s1.id }))).status === 400);
  check("Giao cho người ngoài nhóm dự án → 400", (await call(lead.token, "POST", `/api/projects/${P1}/tasks`, task({ assignee_id: lead.id }))).status === 400);
  check("Thành viên không tự giao nhiệm vụ → 403", (await call(s2.token, "POST", `/api/projects/${P1}/tasks`, task())).status === 403);
  r = await call(s1.token, "POST", `/api/projects/${P1}/tasks`, task());
  const K = r.json.id;
  check("Trưởng dự án giao nhiệm vụ, người nhận được thông báo", r.status === 201 && (await unread(s2, "task.assign")) === 1, r.json);
  check("Người ngoài dự án không xem được nhiệm vụ", (await call(out.token, "GET", `/api/tasks/${K}`)).status === 404 && (await call(other.token, "GET", `/api/tasks/${K}`)).status === 404);
  check("Người thực hiện thấy nhiệm vụ của mình", (await call(s2.token, "GET", "/api/me/tasks")).json.length === 1 && (await call(s2.token, "GET", `/api/tasks/${K}`)).json.actions.join() === "start,submit");
  check("Cập nhật tiến độ thiếu nội dung → 400", (await call(s2.token, "POST", `/api/tasks/${K}/updates`, { progress: 40 })).status === 400);
  check("Người khác không cập nhật tiến độ hộ → 403", (await call(s1.token, "POST", `/api/tasks/${K}/updates`, { note: "x", progress: 10 })).status === 403);
  await call(s2.token, "POST", `/api/tasks/${K}/updates`, { note: "Đã thu được 8 lớp", progress: 40 });
  r = await call(s2.token, "GET", `/api/tasks/${K}`);
  check("Cập nhật tiến độ → Đang thực hiện, có nhật ký", r.json.status === "doing" && r.json.progress === 40 && r.json.updates[0].note === "Đã thu được 8 lớp", r.json);
  check("Người thực hiện không tự xác nhận hoàn thành → 403", (await call(s2.token, "POST", `/api/tasks/${K}/transition`, { action: "approve" })).status === 403);
  check("Gửi sản phẩm thiếu kết quả → 400", (await call(s2.token, "POST", `/api/tasks/${K}/transition`, { action: "submit" })).status === 400);
  const fd = new FormData();
  fd.append("file", new Blob(["%PDF-1.4 bao cao"], { type: "application/pdf" }), "báo cáo.pdf");
  check("Người thực hiện tải tệp sản phẩm", (await call(s2.token, "POST", `/api/tasks/${K}/files`, fd)).status === 201);
  const bad = new FormData();
  bad.append("file", new Blob(["<script>"], { type: "text/html" }), "x.html");
  check("Tệp sai loại bị từ chối", (await call(s2.token, "POST", `/api/tasks/${K}/files`, bad)).status === 400);
  check("Gửi sản phẩm → Chờ kiểm tra", (await call(s2.token, "POST", `/api/tasks/${K}/transition`, { action: "submit", comment: "Đã thu 520 cuốn" })).json.status === "review" && (await unread(s1, "task.submit")) === 1);
  check("Yêu cầu chỉnh sửa thiếu lý do → 400", (await call(s1.token, "POST", `/api/tasks/${K}/transition`, { action: "request_changes" })).status === 400);
  check("Trưởng dự án yêu cầu chỉnh sửa", (await call(s1.token, "POST", `/api/tasks/${K}/transition`, { action: "request_changes", comment: "Phân loại theo lứa tuổi" })).json.status === "changes" && (await unread(s2, "task.request_changes")) === 1);
  await call(s2.token, "POST", `/api/tasks/${K}/transition`, { action: "submit", comment: "Đã phân loại" });
  check("Chủ nhiệm xác nhận hoàn thành", (await call(lead.token, "POST", `/api/tasks/${K}/transition`, { action: "approve" })).json.status === "done" && (await unread(s2, "task.approve")) === 1);
  r = await call(s2.token, "GET", `/api/tasks/${K}`);
  check("Nhiệm vụ xong: 100%, có tệp sản phẩm mở bằng link có hạn", r.json.progress === 100 && r.json.result === "Đã phân loại" && r.json.result_files.length === 1 && r.json.result_files[0].url.startsWith("/files/docs/"), r.json);
  check("Link tệp mở được, link giả → 404", (await call(null, "GET", r.json.result_files[0].url)).status === 200 && (await call(null, "GET", "/files/docs/abc")).status === 404);

  // --- quá hạn + nhắc hạn
  const K2 = (await call(lead.token, "POST", `/api/projects/${P1}/tasks`, task({ title: "Việc trễ", due_date: "2026-01-01" }))).json.id;
  check("Nhiệm vụ quá hạn hiện 'Quá hạn' khi đọc", (await call(s2.token, "GET", `/api/tasks/${K2}`)).json.display_status === "overdue" && (await call(lead.token, "GET", "/api/tasks?status=overdue")).json.items.length === 1);
  check("Chủ nhiệm xem mọi nhiệm vụ của CLB; CLB khác không thấy", (await call(lead.token, "GET", "/api/tasks")).json.items.length === 2 && (await call(other.token, "GET", "/api/tasks")).json.items.length === 0);
  check("Nhắc hạn: thiếu / sai khoá → 404", (await call(null, "POST", "/api/cron/reminders")).status === 404 && (await call(null, "POST", "/api/cron/reminders", null, { "x-cron-secret": "sai" })).status === 404);
  r = await call(null, "POST", "/api/cron/reminders", null, { "x-cron-secret": CRON });
  check("Nhắc hạn gửi cho người thực hiện nhiệm vụ quá hạn", r.json.reminded === 1 && (await unread(s2, "task.overdue")) === 1, r.json);
  check("Mỗi ngày chỉ nhắc 1 lần", (await call(null, "POST", "/api/cron/reminders", null, { "x-cron-secret": CRON })).json.reminded === 0);
  check("Còn nhiệm vụ chưa xong thì không gỡ khỏi dự án", (await call(lead.token, "DELETE", `/api/projects/${P1}/members/${s2.id}`)).status === 400);
  await call(lead.token, "POST", `/api/tasks/${K2}/transition`, { action: "cancel" });

  // --- triển khai, báo cáo, nghiệm thu
  check("Bắt đầu triển khai", (await call(s1.token, "POST", `/api/projects/${P1}/transition`, { action: "start" })).json.status === "running");
  check("Nộp báo cáo thiếu nội dung → 400", (await call(s1.token, "POST", `/api/projects/${P1}/transition`, { action: "report" })).status === 400);
  check("Nộp báo cáo kết quả", (await call(s1.token, "POST", `/api/projects/${P1}/transition`, { action: "report", comment: "Hoàn thành 4 tủ sách" })).json.status === "reporting");
  check("Chủ nhiệm không tự nghiệm thu → 403", (await call(lead.token, "POST", `/api/projects/${P1}/transition`, { action: "accept" })).status === 403);
  check("Ban điều hành nghiệm thu", (await call(T.board, "POST", `/api/projects/${P1}/transition`, { action: "accept" })).json.status === "completed" && (await unread(s2, "project.accept")) === 1);
  check("Dự án đã đóng: không thêm người, không sửa", (await call(lead.token, "POST", `/api/projects/${P1}/members`, { user_id: lead.id })).status === 400 && (await call(T.board, "PATCH", `/api/projects/${P1}`, body())).status === 403);

  // --- trang công khai
  r = await call(null, "GET", "/api/v1/projects");
  check("Trang công khai chỉ có dự án 'Công khai' đã duyệt", r.json.length === 1 && r.json[0].name.vi === "Tủ sách cộng đồng", r.json);
  r = await call(null, "GET", `/api/v1/projects/${r.json[0].project_code}`);
  check("Chi tiết công khai: có nhóm, tiến độ, kết quả; không lộ ngân sách, email", r.status === 200 && r.json.team.length === 2 && r.json.progress === 100 && r.json.result === "Hoàn thành 4 tủ sách" && !JSON.stringify(r.json).includes("triệu") && !JSON.stringify(r.json).includes("@"), r.json);
  check("Dự án nội bộ không có trên trang công khai", (await call(null, "GET", "/api/v1/projects/DA-2027-0002")).status === 404 && (await call(null, "GET", `/api/v1/projects?club=${clubList[4].slug}`)).json.length === 0);

  // --- dashboard
  r = await call(T.admin, "GET", "/api/admin/dashboard");
  check("Dashboard có số liệu dự án", r.json.projects && r.json.projects.running === 0 && r.json.projects.riva_pending === 0, r.json.projects);
  r = await call(riva.token, "GET", "/api/admin/dashboard");
  check("RIVA vào được dashboard, chỉ có phần dự án", r.status === 200 && r.json.members === false, r.json);

  // --- chủ nhiệm quản lý CLB của mình
  r = await call(lead.token, "GET", "/api/clubs");
  check("Chủ nhiệm chỉ thấy CLB mình trong quản trị CLB", r.status === 200 && r.json.length === 1 && r.json[0].id === A, r.json.length);
  const club = (await call(lead.token, "GET", `/api/clubs/${A}`)).json;
  check("Trang CLB có ban chủ nhiệm và số thành viên", club.board.some((b) => b.role === "club_leader" && b.name === "Trần Chủ Nhiệm") && club.members === 3 && club.full === false, club);
  const { id: _i, board: _b, members: _m, full: _f, created_at: _c, updated_at: _u, ...clubData } = club;
  r = await call(lead.token, "PATCH", `/api/clubs/${A}`, { ...clubData, recruiting: false, status: "archived", schedule: { vi: "Thứ 7 hằng tuần", en: "Every Saturday" } });
  const after = (await call(lead.token, "GET", `/api/clubs/${A}`)).json;
  check("Chủ nhiệm sửa lịch sinh hoạt, đóng tuyển; không đổi được trạng thái CLB", r.status === 200 && after.schedule.vi === "Thứ 7 hằng tuần" && after.recruiting === false && after.status === "active", after);
  check("Chủ nhiệm sửa CLB khác → 404", (await call(lead.token, "PATCH", `/api/clubs/${B}`, clubData)).status === 404);
  r = await call(lead.token, "POST", `/api/clubs/${A}/announce`, { title: "Lịch sinh hoạt tuần này", body: "Thứ 7, 8 giờ, phòng A2" });
  check("Chủ nhiệm gửi thông báo lịch sinh hoạt cho thành viên CLB", r.json.sent === 3 && (await unread(s1, "club.announce")) === 1 && (await unread(out, "club.announce")) === 0, r.json);
  r = await call(null, "GET", `/api/v1/clubs/${clubList[3].slug}`);
  check("Trang CLB công khai có tên chủ nhiệm, không có email", r.json.board[0].name === "Trần Chủ Nhiệm" && !JSON.stringify(r.json).includes("@"), r.json.board);
}
