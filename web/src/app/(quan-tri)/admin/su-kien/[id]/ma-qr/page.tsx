import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { apiPage } from "@/quan-tri/lib/api";
import type { EventDetail } from "@/quan-tri/lib/data/events";

export const metadata = { title: "Mã QR điểm danh" };

/** Mã QR để chiếu lên màn hình / in ra. Thành viên quét bằng điện thoại, đăng nhập (nếu chưa) là điểm danh */
export default async function QrPage({ params }: PageProps<"/admin/su-kien/[id]/ma-qr">) {
  const { id } = await params;
  const ev = await apiPage<EventDetail>(`/api/events/${encodeURIComponent(id)}`);
  if (!ev.checkin_path) notFound();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
  const svg = await QRCode.toString(`${origin}/vi${ev.checkin_path}`, { type: "svg", errorCorrectionLevel: "M", margin: 1 });
  return (
    <main className="mx-auto max-w-xl text-center">
      <h1 className="text-3xl font-semibold">{ev.name.vi}</h1>
      <p className="mt-2 text-coal-500">Quét mã bằng điện thoại để điểm danh</p>
      <div role="img" aria-label="Mã QR điểm danh" className="mx-auto mt-6 max-w-md rounded-2xl border border-line bg-white p-4" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="mt-6 text-sm text-coal-500">Cần có tài khoản thành viên và đăng ký đã được xác nhận. Khách không có tài khoản: ban tổ chức điểm danh tay.</p>
    </main>
  );
}
