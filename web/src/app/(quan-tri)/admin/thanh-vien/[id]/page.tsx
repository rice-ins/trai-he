import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { INTEREST_LABELS, LEVEL_LABELS, MEMBERSHIP_ACTION_LABELS, MEMBERSHIP_LABELS, type MembershipAction, type MembershipStatus } from "@clb/shared/domain/member";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { statusTone, type MemberDetail } from "@/quan-tri/lib/data/members";
import { AddToClub, LockAccount, MembershipActions } from "@/quan-tri/components/admin/member-actions";

const fmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const actionLabel = (a: string) => (a === "request" ? "Gửi yêu cầu" : a === "add" ? "Được thêm vào CLB" : (MEMBERSHIP_ACTION_LABELS[a as MembershipAction]?.vi ?? a));
const statusLabel = (s: string) => MEMBERSHIP_LABELS[s as MembershipStatus]?.vi ?? s;

/** Hồ sơ 1 thành viên: thông tin, các CLB (duyệt / khoá…), lịch sử tham gia. Ngoài phạm vi của mình → 404 */
export default async function MemberPage({ params }: PageProps<"/admin/thanh-vien/[id]">) {
  const { id } = await params;
  const m = await apiPage<MemberDetail>(`/api/members/${encodeURIComponent(id)}`);
  const p = m.profile;
  const joined = new Set(m.memberships.filter((x) => x.status === "active").map((x) => x.club_id));
  const info: [string, string][] = [
    ["Email", m.email],
    ["Số điện thoại", p.phone],
    ["Ngày sinh", p.dob ? p.dob.split("-").reverse().join("/") : ""],
    ["Trường", p.school],
    ["Cấp học", LEVEL_LABELS[p.level as keyof typeof LEVEL_LABELS]?.vi ?? p.level],
    ["Tỉnh / thành phố", p.province],
    ["Lĩnh vực quan tâm", p.interests.map((i) => INTEREST_LABELS[i as keyof typeof INTEREST_LABELS]?.vi ?? i).join(", ")],
    ["Ngày đăng ký", fmt.format(new Date(p.created_at))],
  ];
  const card = "rounded-xl border border-line bg-white p-5";

  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/thanh-vien" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Thành viên
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          {p.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatar_url} alt="" className="size-14 rounded-full object-cover" />
          ) : (
            <span aria-hidden className="grid size-14 place-items-center rounded-full bg-brand-100 text-lg font-semibold text-brand-600">
              {p.full_name.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <h1 className="text-2xl font-semibold">{p.full_name}</h1>
            <p className="text-sm text-coal-500">
              {p.member_code}
              {m.account_status === "locked" && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Tài khoản đã khoá</span>}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-semibold">Thông tin cá nhân</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {info.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9rem_minmax(0,1fr)] gap-2">
                  <dt className="text-coal-500">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {p.bio && <p className="mt-3 border-t border-line pt-3 text-sm whitespace-pre-line text-coal-700">{p.bio}</p>}
          </section>
          {m.guardian && (
            <section className={card}>
              <h2 className="font-semibold">Phụ huynh / người giám hộ</h2>
              <p className="mt-2 text-sm">
                {m.guardian.full_name} <span className="text-coal-500">({m.guardian.relationship})</span>
              </p>
              <p className="text-sm text-coal-700">{[m.guardian.phone, m.guardian.email].filter(Boolean).join(" · ")}</p>
            </section>
          )}
          {m.all && (
            <section className={card}>
              <h2 className="font-semibold">Tài khoản</h2>
              <p className="mt-1 mb-3 text-sm text-coal-500">Khoá tài khoản chặn đăng nhập ở mọi câu lạc bộ. Muốn dừng ở một CLB, dùng “Tạm khóa” ở CLB đó.</p>
              <LockAccount userId={m.user_id} locked={m.account_status === "locked"} />
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-semibold">Câu lạc bộ</h2>
            <ul className="mt-3 divide-y divide-line">
              {m.memberships.map((x) => (
                <li key={x.id} className="space-y-2 py-3 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{x.club}</span>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", statusTone[x.status])}>{statusLabel(x.status)}</span>
                  </div>
                  {x.member_note && x.status === "pending" && <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-coal-700">Thành viên bổ sung: {x.member_note}</p>}
                  {x.last_comment && x.status !== "active" && x.status !== "pending" && <p className="text-sm text-coal-500">Lời nhắn đã gửi: {x.last_comment}</p>}
                  <MembershipActions id={x.id} status={x.status} />
                </li>
              ))}
              {m.memberships.length === 0 && <li className="py-2 text-sm text-coal-500">Chưa tham gia câu lạc bộ nào.</li>}
            </ul>
            <div className="mt-3 border-t border-line pt-3">
              <AddToClub userId={m.user_id} clubs={m.clubs.filter((c) => !joined.has(c.id))} />
            </div>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Lịch sử tham gia</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {m.history.map((h) => (
                <li key={h.id} className="border-l-2 border-line pl-3">
                  <p>
                    <span className="font-medium">{actionLabel(h.action)}</span> · {h.club}
                    {h.previous_status && (
                      <span className="text-coal-500">
                        {" "}
                        ({statusLabel(h.previous_status)} → {statusLabel(h.new_status)})
                      </span>
                    )}
                  </p>
                  {h.comment && <p className="text-coal-700">“{h.comment}”</p>}
                  <p className="text-xs text-coal-500">
                    {fmt.format(new Date(h.at))} · {h.actor}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </main>
  );
}
