// Đợt 5: hồ sơ năng lực (TC06, TC07, TC08), minh chứng riêng tư (TC14), phân hệ RIVA, báo cáo (TC15).
import ExcelJS from "exceljs";

export async function run({ call, check, person, unread, pdf, db, id, T, clubList, BASE }) {
  const A = clubList[1];
  const B = clubList[3];
  const lead = await person("p-lead@x.vn", "Trần Chủ Nhiệm", [A.id], [["club_leader", "club", A.id]]);
  const other = await person("p-other@x.vn", "Lê Khác", [B.id], [["club_leader", "club", B.id]]);
  const adv = await person("p-adv@x.vn", "Phạm Cố Vấn", [], [["advisor", "club", A.id]]);
  const s1 = await person("p-s1@x.vn", "Nguyễn Văn Một", [A.id]);
  const s2 = await person("p-s2@x.vn", "Nguyễn Thị Hai", [A.id]);
  const riva = await person("p-riva@x.vn", "Đại diện RIVA", [], [["riva_rep", "global", null]]);
  const me = (p, method, path = "", body) => call(p.token, method, `/api/me/portfolio${path}`, body);
  const item = (over = {}) => ({ category: "arts", title: "Tranh sơn dầu", role: "Tác giả", description: "Tranh dự triển lãm", start_date: "2026-03-01", end_date: "2026-04-01", club_id: A.id, ...over });

  // --- tạo, sửa
  check("Thiếu tên → 400 kèm mã lỗi", (await me(s1, "POST", "", item({ title: "" }))).json.code === "title");
  check("Gắn CLB mình không tham gia → 400", (await me(s1, "POST", "", item({ club_id: B.id }))).json.code === "club");
  check("Gắn dự án mình không tham gia → 400", (await me(s1, "POST", "", item({ project_id: "000000000000000000000001" }))).json.code === "related");
  let r = await me(s1, "POST", "", item());
  const P = r.json.id;
  r = await me(s1, "GET");
  check("Tạo nội dung: Nháp, mặc định riêng tư, chia sẻ mặc định tắt", r.json.items[0].status === "draft" && r.json.items[0].visibility === "private" && r.json.share.enabled === false && r.json.share.token === "", r.json);

  // --- TC06, TC07
  check("TC07 Thiếu minh chứng: lưu nháp được, gửi xác nhận → 400", (await me(s1, "PUT", `/${P}`, item({ title: "Tranh sơn dầu mùa xuân" }))).status === 200 && (await me(s1, "POST", `/${P}/submit`)).json.code === "evidence");
  check("TC06 Tự xác nhận hồ sơ của mình → 403", (await me(s1, "POST", `/${P}/verify`)).status === 403 && (await call(s1.token, "POST", `/api/portfolio/${P}/transition`, { action: "verify" })).status === 403);
  await me(s1, "PUT", `/${P}`, { ...item({ title: "Tranh sơn dầu mùa xuân" }), status: "verified", verified_by: s1.id });
  check("TC06 Gửi kèm status trong form cũng không đổi được trạng thái", (await me(s1, "GET")).json.items[0].status === "draft");
  check("Minh chứng link không phải http(s) → 400", (await me(s1, "POST", `/${P}/evidence`, { url: "javascript:alert(1)" })).json.code === "url");
  check("Tải minh chứng PDF và link", (await me(s1, "POST", `/${P}/evidence`, pdf("giấy khen.pdf"))).status === 201 && (await me(s1, "POST", `/${P}/evidence`, { url: "https://example.com/tranh", name: "Ảnh tranh" })).status === 201);
  check("Tệp sai loại → 400", (await me(s1, "POST", `/${P}/evidence`, pdf("x.html", "text/html"))).status === 400);

  // --- TC04, TC14
  check("TC04 Người khác không sửa / gửi / xoá được nội dung của mình", (await me(s2, "PUT", `/${P}`, item())).status === 404 && (await me(s2, "POST", `/${P}/submit`)).status === 404 && (await me(s2, "DELETE", `/${P}`)).status === 404);
  check("Chủ nhiệm chưa thấy nội dung khi chưa gửi", (await call(lead.token, "GET", `/api/portfolio/${P}`)).status === 404);
  await me(s1, "POST", `/${P}/submit`);
  check("Gửi xác nhận → chủ nhiệm CLB được báo", (await unread(lead, "portfolio.submit")) === 1);
  const fileId = (await db.collection("portfolio_items").findOne({ _id: id(P) })).evidence[0].file_id;
  check("TC14 Người không có quyền không lấy được minh chứng", (await call(s2.token, "GET", `/api/portfolio/${P}`)).status === 404 && (await call(other.token, "GET", `/api/portfolio/${P}`)).status === 404 && (await call(riva.token, "GET", `/api/portfolio/${P}`)).status === 404);
  check("TC14 Gọi thẳng bằng mã tệp, ở mọi đường → 404", (await call(null, "GET", `/files/docs/${fileId}`)).status === 404 && (await call(s2.token, "GET", `/files/media/${fileId}/x.pdf`)).status === 404);
  check("Đã gửi thì không sửa, không gỡ minh chứng", (await me(s1, "PUT", `/${P}`, item())).json.code === "locked" && (await me(s1, "DELETE", `/${P}`)).status === 400);
  check("Thành viên xem hàng chờ xác nhận → 403", (await call(s2.token, "GET", "/api/portfolio")).status === 403);
  check("Chủ nhiệm CLB khác không thấy trong hàng chờ", (await call(other.token, "GET", "/api/portfolio?status=waiting")).json.length === 0);

  // --- kiểm tra
  r = await call(lead.token, "GET", `/api/portfolio/${P}`);
  check("Người kiểm tra mở được minh chứng", r.json.evidence.length === 2 && (await fetch(BASE + r.json.evidence[0].url)).status === 200 && r.json.actions.join() === "review,verify,revise,reject", r.json);
  check("Cố vấn nhận xét được nhưng không quyết định", (await call(adv.token, "POST", `/api/portfolio/${P}/comment`, { comment: "Nên thêm ảnh rõ hơn" })).status === 201 && (await call(adv.token, "POST", `/api/portfolio/${P}/transition`, { action: "verify" })).status === 403 && (await unread(s1, "portfolio.comment")) === 1);
  await call(lead.token, "POST", `/api/portfolio/${P}/transition`, { action: "review" });
  check("TC08 Từ chối thiếu lý do → 400", (await call(lead.token, "POST", `/api/portfolio/${P}/transition`, { action: "reject" })).status === 400);
  await call(lead.token, "POST", `/api/portfolio/${P}/transition`, { action: "reject", comment: "Minh chứng không rõ" });
  r = (await me(s1, "GET")).json.items[0];
  check("TC08 Từ chối: lưu lý do và báo thành viên", r.status === "rejected" && r.last_comment === "Minh chứng không rõ" && (await unread(s1, "portfolio.reject")) === 1, r);
  await me(s1, "POST", `/${P}/submit`);
  await call(lead.token, "POST", `/api/portfolio/${P}/transition`, { action: "revise", comment: "Thêm ảnh" });
  await me(s1, "POST", `/${P}/submit`);
  await call(lead.token, "POST", `/api/portfolio/${P}/transition`, { action: "verify" });
  r = (await me(s1, "GET")).json.items[0];
  check("Xác nhận: ghi người và thời điểm", r.status === "verified" && r.verified_by === "Trần Chủ Nhiệm" && !!r.verified_at, r);
  check("Lịch sử đủ các lần xử lý", (await call(lead.token, "GET", `/api/portfolio/${P}`)).json.history.filter((h) => h.action !== "comment").length === 7);
  check("Nội dung đã xác nhận: muốn sửa phải rút về, mất nhãn xác nhận", (await me(s1, "PUT", `/${P}`, item())).json.code === "locked" && (await me(s1, "POST", `/${P}/withdraw`)).json.status === "self_declared" && (await me(s1, "GET")).json.items[0].verified_at === null);
  await me(s1, "POST", `/${P}/submit`);
  await call(lead.token, "POST", `/api/portfolio/${P}/transition`, { action: "verify" });

  // chủ nhiệm không tự xác nhận hồ sơ của mình
  const L = (await me(lead, "POST", "", item({ title: "Quản lý CLB" }))).json.id;
  await me(lead, "POST", `/${L}/evidence`, { url: "https://example.com/a" });
  await me(lead, "POST", `/${L}/submit`);
  check("TC06 Chủ nhiệm cũng không tự xác nhận hồ sơ của mình; Ban điều hành xác nhận", (await call(lead.token, "POST", `/api/portfolio/${L}/transition`, { action: "verify" })).status === 403 && (await call(T.board, "POST", `/api/portfolio/${L}/transition`, { action: "verify" })).json.status === "verified");

  // --- chia sẻ
  const Q = (await me(s1, "POST", "", item({ title: "Mục bí mật", category: "awards" }))).json.id;
  r = await me(s1, "POST", "/share", { enabled: true });
  const token = r.json.token;
  r = await call(null, "GET", `/api/v1/portfolio/${token}`);
  check("Bật chia sẻ: chưa chọn mục nào thì không lộ mục nào, không lộ trường", r.status === 200 && r.json.items.length === 0 && r.json.school === "", r.json);
  check("Mục nháp không đặt công khai được", (await me(s1, "POST", `/${Q}/visibility`, { public: true })).status === 400);
  await me(s1, "POST", `/${P}/visibility`, { public: true });
  r = await call(null, "GET", `/api/v1/portfolio/${token}`);
  check("Chỉ mục đã chọn hiện ra, có nhãn đã xác nhận; không có minh chứng, email, ngày sinh", r.json.items.length === 1 && r.json.items[0].verified === true && !/evidence|@|dob|phone|files\/docs/.test(JSON.stringify(r.json)), r.json);
  const t2 = (await me(s1, "POST", "/share", { enabled: true, renew: true })).json.token;
  check("Tạo link mới → link cũ hết hiệu lực; tắt → link mới cũng hết", (await call(null, "GET", `/api/v1/portfolio/${token}`)).status === 404 && (await call(null, "GET", `/api/v1/portfolio/${t2}`)).status === 200 && (await me(s1, "POST", "/share", { enabled: false })).status === 200 && (await call(null, "GET", `/api/v1/portfolio/${t2}`)).status === 404);
  check("Xoá mục nháp được; mục đã gửi thì không", (await me(s1, "DELETE", `/${Q}`)).status === 200 && (await me(s1, "DELETE", `/${P}`)).status === 400);

  // --- tự sinh từ dự án và sự kiện
  const D = (await call(lead.token, "POST", "/api/projects", { name_vi: "Triển lãm", club_id: A.id, lead_id: s1.id, goals: "x", content: "x", outputs: "x", start_date: "2026-01-01", end_date: "2027-12-31", needs_riva_review: false })).json.id;
  const act = (t, a, c) => call(t, "POST", `/api/projects/${D}/transition`, { action: a, comment: c });
  await act(lead.token, "submit"); await act(T.board, "board_approve");
  await call(lead.token, "POST", `/api/projects/${D}/members`, { user_id: s2.id });
  await act(lead.token, "start"); await act(lead.token, "report", "Trưng bày 40 tranh"); await act(T.board, "accept");
  const auto1 = (await me(s1, "GET")).json.items.find((i) => i.source === "project");
  const auto2 = (await me(s2, "GET")).json.items.find((i) => i.source === "project");
  check("Dự án nghiệm thu → hồ sơ của nhóm có mục đã xác nhận, vẫn riêng tư", auto1?.status === "verified" && auto1.category === "leadership" && auto2?.category === "arts" && auto2.visibility === "private", [auto1, auto2]);
  check("Mục tự sinh không sửa, không rút, không xoá", (await me(s2, "PUT", `/${auto2.id}`, item())).status === 400 && (await me(s2, "POST", `/${auto2.id}/withdraw`)).status === 400 && (await me(s2, "DELETE", `/${auto2.id}`)).status === 400);
  const at = (h) => new Date(Date.now() + h * 3600_000 + 7 * 3600_000).toISOString().slice(0, 16);
  const ev = (await call(lead.token, "POST", "/api/events", { name_vi: "Giao lưu", type: "meeting", club_id: A.id, owner_id: lead.id, starts_at: at(1), ends_at: at(2), location: "A1", content_vi: "x", capacity: "0" })).json;
  const eAct = (t, a) => call(t, "POST", `/api/events/${ev.id}/transition`, { action: a });
  await eAct(lead.token, "submit"); await eAct(T.board, "approve");
  await call(s1.token, "POST", `/api/me/events/${ev.event_code}/register`); await call(s2.token, "POST", `/api/me/events/${ev.event_code}/register`);
  await eAct(lead.token, "start");
  const regs = (await call(lead.token, "GET", `/api/events/${ev.id}`)).json.registrations;
  await call(lead.token, "POST", `/api/events/${ev.id}/registrations/${regs[0].id}/attend`);
  await eAct(lead.token, "finish");
  const has = async (p) => (await me(p, "GET")).json.items.some((i) => i.source === "event");
  check("Sự kiện kết thúc → chỉ người có mặt có mục trong hồ sơ", (await has(s1)) && !(await has(s2)));
  await call(lead.token, "POST", `/api/events/${ev.id}/registrations/${regs[1].id}/attend`);
  await call(lead.token, "POST", `/api/events/${ev.id}/registrations/${regs[0].id}/absent`);
  check("Sửa điểm danh sau khi kết thúc → hồ sơ cập nhật theo", !(await has(s1)) && (await has(s2)));

  // --- RIVA
  check("Hồ sơ bảo trợ: RIVA sửa được, chủ nhiệm không", (await call(riva.token, "PUT", "/api/riva/sponsor", { name: { vi: "Viện RIVA", en: "RIVA Institute" } })).status === 200 && (await call(lead.token, "PUT", "/api/riva/sponsor", { name: { vi: "x" } })).status === 403);
  check("Hồ sơ bảo trợ mới hiện ở nội dung công khai", JSON.stringify((await call(null, "GET", "/api/v1/sites/clb/content")).json).includes("Viện RIVA"));
  const AD = (await call(riva.token, "POST", "/api/riva/advisors", { name: "TS. Mai Lan", position: { vi: "Giảng viên", en: "Lecturer" }, club_ids: [A.id], published: false })).json.id;
  check("Cố vấn chưa công khai thì không hiện", (await call(null, "GET", "/api/v1/advisors")).json.length === 0);
  await call(riva.token, "PUT", `/api/riva/advisors/${AD}`, { name: "TS. Mai Lan", position: { vi: "Giảng viên", en: "Lecturer" }, club_ids: [A.id], published: true });
  r = await call(null, "GET", "/api/v1/advisors");
  check("Cố vấn công khai kèm CLB phụ trách", r.json.length === 1 && r.json[0].clubs[0].vi === A.name.vi, r.json);
  check("Thành viên không quản lý được cố vấn", (await call(s1.token, "GET", "/api/riva/advisors")).status === 403);
  const brand = (over = {}) => { const fd = pdf("poster.pdf"); for (const [k, v] of Object.entries({ club_id: A.id, title: "Poster triển lãm", purpose: "In logo RIVA ở góc", ...over })) fd.append(k, v); return fd; };
  check("Chủ nhiệm xin dùng logo RIVA cho CLB mình, không xin cho CLB khác", (await call(lead.token, "POST", "/api/riva/brand", brand())).status === 201 && (await call(lead.token, "POST", "/api/riva/brand", brand({ club_id: B.id }))).status === 403 && (await unread(riva, "brand.request")) === 1);
  const BR = (await call(riva.token, "GET", "/api/riva/brand")).json.items[0].id;
  check("Ban điều hành không quyết định thay RIVA; từ chối phải có lý do", (await call(T.board, "POST", `/api/riva/brand/${BR}/approve`)).status === 403 && (await call(riva.token, "POST", `/api/riva/brand/${BR}/decline`, {})).status === 400);
  check("RIVA duyệt → chủ nhiệm được báo; duyệt lần 2 → 400", (await call(riva.token, "POST", `/api/riva/brand/${BR}/approve`)).status === 200 && (await unread(lead, "brand.approve")) === 1 && (await call(riva.token, "POST", `/api/riva/brand/${BR}/approve`)).status === 400);
  check("Chủ nhiệm CLB khác không thấy yêu cầu", (await call(other.token, "GET", "/api/riva/brand")).json.items.length === 0);
  check("Chủ nhiệm và RIVA tải được logo; thành viên thì không", (await call(lead.token, "POST", "/api/sites/clb/media", pdf("a.pdf"))).status === 201 && (await call(riva.token, "POST", "/api/sites/clb/media", pdf("a.pdf"))).status === 201 && (await call(s1.token, "POST", "/api/sites/clb/media", pdf("a.pdf"))).status === 404);

  // --- báo cáo, TC15
  const rep = (t, qs = "") => call(t, "GET", `/api/reports?${qs}`);
  r = await rep(T.board, `from=2026-01-01&to=2027-12-31&club=${A.id}`);
  check("Báo cáo 1 CLB: đúng số thành viên, dự án, sự kiện, hồ sơ xác nhận", r.json.by_club.length === 1 && r.json.totals.members === 3 && r.json.totals.projects_done === 1 && r.json.totals.events === 1 && r.json.totals.attended === 1 && r.json.totals.verified === 5, r.json.totals);
  check("Kỳ không có dữ liệu → 0", (await rep(T.board, "from=2020-01-01&to=2020-12-31")).json.totals.projects === 0);
  check("Khoảng ngày ngược / sai → 400", (await rep(T.board, "from=2027-01-01&to=2026-01-01")).status === 400 && (await rep(T.board, "from=abc")).status === 400);
  check("Chủ nhiệm chỉ có báo cáo CLB mình; xin CLB khác → 404; thành viên → 403", (await rep(lead.token)).json.by_club.length === 1 && (await rep(lead.token, `club=${B.id}`)).status === 404 && (await rep(s1.token)).status === 403);
  r = await rep(riva.token, "from=2026-01-01&to=2027-12-31");
  check("RIVA thấy số tổng của mọi CLB nhưng không thấy chi tiết dự án nội bộ chưa gửi RIVA", r.json.totals.projects === 1 && r.json.projects.length === 0, r.json.projects);
  const res = await fetch(`${BASE}/api/reports/export.xlsx?from=2026-01-01&to=2027-12-31&club=${A.id}`, { headers: { authorization: `Bearer ${T.board}` } });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await res.arrayBuffer());
  const sum = wb.getWorksheet("Tổng hợp theo CLB");
  check("TC15 File Excel đúng bộ lọc và khớp số trên màn hình", sum.rowCount === 3 && sum.getRow(2).getCell(1).value === A.name.vi && sum.getRow(2).getCell(2).value === 3 && wb.getWorksheet("Dự án").rowCount === 2 && wb.getWorksheet("Bộ lọc").getRow(4).getCell(2).value === A.name.vi, sum.getSheetValues());
  check("Dashboard có số minh chứng chờ xác nhận", (await call(T.board, "GET", "/api/admin/dashboard")).json.evidence === 0);
}
