import Link from "next/link";
import { Logo } from "@/quan-tri/components/ui/logo";

/** Không có trang / không có quyền xem (vd tài khoản chưa được cấp vai trò hoặc đã bị khoá) */
export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-brand-50 p-5">
      <div className="max-w-sm rounded-2xl border border-line bg-white p-8 text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-6 text-xl font-semibold">Không tìm thấy hoặc chưa có quyền</h1>
        <p className="mt-2 text-sm text-coal-500">Trang không tồn tại, hoặc tài khoản của bạn chưa được cấp quyền xem. Liên hệ quản lý nếu bạn cần truy cập.</p>
        <Link href="/admin" className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Về trang chính</Link>
      </div>
    </main>
  );
}
