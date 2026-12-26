import { Logo } from "@/quan-tri/components/ui/logo";
import { SetPasswordForm } from "./set-password-form";

export const metadata = { title: "Đặt mật khẩu" };

/** Đích của link mời / link quên mật khẩu trong email */
export default async function SetPasswordPage({ searchParams }: PageProps<"/dat-mat-khau">) {
  const { token } = await searchParams;
  return (
    <main className="grid min-h-svh place-items-center bg-brand-50 p-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Logo />
        <h1 className="mt-6 text-xl font-semibold">Đặt mật khẩu</h1>
        <SetPasswordForm token={typeof token === "string" ? token : ""} />
      </div>
    </main>
  );
}
