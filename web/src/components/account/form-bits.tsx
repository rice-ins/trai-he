import { cn } from "@/lib/utils/cn";

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-base text-coal-900 placeholder:text-coal-300 focus:border-coal-900 focus:outline-none aria-invalid:border-red-500 disabled:bg-sand disabled:text-muted";
export const primaryButton = "inline-flex h-12 items-center justify-center rounded-full bg-gold-500 px-7 font-semibold text-coal-950 hover:bg-gold-400 disabled:opacity-60";
export const outlineButton = "inline-flex h-10 items-center justify-center rounded-full border border-coal-900/15 bg-white px-4 text-sm font-semibold text-coal-900 hover:border-coal-900/40 disabled:opacity-60";

/** Nhãn + ô nhập + lỗi ngay bên dưới (nối với ô nhập bằng aria-describedby) */
export function Field({ id, label, optional, hint, error, className, children }: { id: string; label: string; optional?: string; hint?: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium text-coal-900">
        {label} {optional && <span className="font-normal text-muted">({optional})</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function Alert({ ok, children }: { ok?: boolean; children: React.ReactNode }) {
  return (
    <p role={ok ? "status" : "alert"} className={cn("rounded-xl px-4 py-3 text-sm", ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700")}>
      {children}
    </p>
  );
}

/** Khung thẻ căn giữa cho đăng nhập / xác thực */
export function AuthCard({ title, lead, children }: { title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="bg-sand">
      <div className="mx-auto w-full max-w-md px-5 py-16 md:py-24">
        <div className="rounded-card border border-line bg-white p-7 shadow-soft sm:p-9">
          <h1 className="text-3xl font-semibold text-coal-900">{title}</h1>
          {lead && <p className="mt-2 leading-relaxed text-muted">{lead}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </main>
  );
}
