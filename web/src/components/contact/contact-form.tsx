"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck } from "lucide-react";
import type { Dictionary } from "@/i18n";
import { contactSchema, type ContactInput } from "@/lib/schemas/contact";
import { cn } from "@/lib/utils/cn";

const newId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
const input = "w-full rounded-xl border border-line bg-white px-4 py-3 text-base text-coal-900 placeholder:text-coal-300 focus:border-coal-900 focus:outline-none aria-invalid:border-red-500";

type T = Dictionary["contact"];

/** Form liên hệ (WEB11). Lỗi hiện ngay dưới từng ô; gửi không được thì báo rõ, giữ nguyên nội dung đã nhập */
export function ContactForm({ t, subject = "" }: { t: T; subject?: string }) {
  const requestId = useRef(newId());
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { fullName: "", email: "", phone: "", subject, message: "", website: "", request_id: requestId.current },
  });
  const err = (key: keyof ContactInput) => {
    const code = errors[key]?.message as keyof T["errors"] | undefined;
    return code ? (t.errors[code] ?? t.errors.server) : "";
  };

  const submit = handleSubmit(async (values) => {
    setFailure("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: keyof T["errors"] };
      if (!res.ok || !json.ok) return setFailure(t.errors[json.code ?? "server"] ?? t.errors.server);
      setSent(true);
    } catch {
      setFailure(t.errors.server);
    }
  });

  if (sent) {
    return (
      <div role="status" className="rounded-card border border-line bg-white p-8 shadow-soft">
        <CircleCheck className="size-10 text-green-700" aria-hidden />
        <h2 className="mt-4 text-2xl font-semibold text-coal-900">{t.sentTitle}</h2>
        <p className="mt-2 leading-relaxed text-muted">{t.sentBody}</p>
        <button
          type="button"
          onClick={() => {
            requestId.current = newId();
            reset({ fullName: "", email: "", phone: "", subject: "", message: "", website: "", request_id: requestId.current });
            setSent(false);
          }}
          className="mt-6 inline-flex h-11 items-center rounded-full border border-coal-900/15 px-5 text-sm font-semibold text-coal-900 hover:border-coal-900/40"
        >
          {t.sendAnother}
        </button>
      </div>
    );
  }

  const field = (key: "fullName" | "email" | "phone" | "subject", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, optional = false) => (
    <div>
      <label htmlFor={`contact-${key}`} className="text-sm font-medium text-coal-900">
        {label} {optional && <span className="font-normal text-muted">({t.optional})</span>}
      </label>
      <input id={`contact-${key}`} {...props} {...register(key)} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `contact-${key}-error` : undefined} className={cn(input, "mt-1.5")} />
      {errors[key] && (
        <p id={`contact-${key}-error`} className="mt-1.5 text-sm text-red-600">
          {err(key)}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        {field("fullName", t.fullName, { autoComplete: "name" })}
        {field("email", t.email, { type: "email", autoComplete: "email", inputMode: "email" })}
        {field("phone", t.phone, { type: "tel", autoComplete: "tel", inputMode: "tel" }, true)}
        {field("subject", t.subject, {}, true)}
      </div>
      <div>
        <label htmlFor="contact-message" className="text-sm font-medium text-coal-900">
          {t.message}
        </label>
        <textarea id="contact-message" rows={6} {...register("message")} aria-invalid={!!errors.message} aria-describedby={errors.message ? "contact-message-error" : undefined} className={cn(input, "mt-1.5 resize-y")} />
        {errors.message && (
          <p id="contact-message-error" className="mt-1.5 text-sm text-red-600">
            {err("message")}
          </p>
        )}
      </div>
      {/* ô bẫy bot: ẩn với người dùng và trình đọc màn hình */}
      <div aria-hidden className="absolute -left-[9999px] size-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>
      {failure && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {failure}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSubmitting} className="inline-flex h-12 items-center rounded-full bg-gold-500 px-7 font-semibold text-coal-950 hover:bg-gold-400 disabled:opacity-60">
          {isSubmitting ? t.sending : t.send}
        </button>
        <p className="text-sm text-muted">{t.privacy}</p>
      </div>
    </form>
  );
}
