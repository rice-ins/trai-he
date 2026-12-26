import Link from "next/link";
import { Logo } from "@/quan-tri/components/ui/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Đăng nhập" };

/** Trang đăng nhập bằng email + mật khẩu */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-svh place-items-center bg-brand-50 p-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Link href="/" aria-label="Về trang chủ" className="inline-block">
          <Logo />
        </Link>
        <h1 className="mt-6 text-xl font-semibold">Đăng nhập trang quản trị</h1>
        <p className="mt-1 text-sm text-coal-500">Dùng tài khoản được mời qua email.</p>
        <LoginForm next={typeof next === "string" && next.startsWith("/admin") ? next : "/admin"} />
        <Link href="/" className="mt-5 block text-center text-sm text-coal-500 hover:text-coal-900">
          ← Về trang chủ
        </Link>
      </div>
    </main>
  );
}
