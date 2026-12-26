import { Injectable, Logger } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";

type Mail = { from: string; to: string; replyTo?: string; subject: string; text: string; html: string };

/** "RIVA <no-reply@riva.info.vn>" → { name: "RIVA", email: "no-reply@riva.info.vn" } */
function parseAddress(v: string) {
  const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || undefined, email: m[2].trim() } : { name: undefined, email: v.trim() };
}

/** Resend — https://resend.com/docs/api-reference/emails/send-email */
async function sendResend(key: string, m: Mail) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: m.from, to: [m.to], reply_to: m.replyTo, subject: m.subject, text: m.text, html: m.html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

/** Brevo — https://developers.brevo.com/reference/sendtransacemail */
async function sendBrevo(key: string, m: Mail) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: parseAddress(m.from),
      to: [{ email: m.to }],
      replyTo: m.replyTo ? { email: m.replyTo } : undefined,
      subject: m.subject,
      textContent: m.text,
      htmlContent: m.html,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

/**
 * Gửi email. Thứ tự: Resend → Brevo (API HTTPS, chạy được trên Render gói miễn phí vốn chặn cổng SMTP)
 * → SMTP → chưa cấu hình gì thì in nội dung (kèm link) ra log để dùng khi chạy trên máy.
 */
@Injectable()
export class MailService {
  private readonly log = new Logger("Mail");
  private readonly transport: Transporter | null = env.smtp.host
    ? nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      })
    : null;

  /** Trả về true nếu đã gửi đi (false = chưa cấu hình, chỉ in ra log). Gửi lỗi → ném lỗi cho nơi gọi xử lý */
  async send(to: string, subject: string, text: string, link?: string, opts: { replyTo?: string; logBody?: boolean; button?: string } = {}) {
    const { resendKey, brevoKey, from } = env.mail;
    if (!resendKey && !brevoKey && !this.transport) {
      const body = opts.logBody ? `\n${text.replace(/^/gm, "  | ")}` : "";
      this.log.warn(`Chưa cấu hình gửi email — email tới ${to}: "${subject}"${link ? `\n  Link: ${link}` : ""}${body}`);
      return false;
    }
    const html = text
      .split("\n")
      .map((l) => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`)
      .join("")
      .concat(link ? `<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#E9BB55;color:#0d2236;border-radius:8px;text-decoration:none;font-weight:600">${opts.button ?? "Đặt mật khẩu"}</a></p><p style="color:#666;font-size:12px">${link}</p>` : "");
    const mail: Mail = { from, to, replyTo: opts.replyTo, subject, text: link ? `${text}\n\n${link}` : text, html };

    try {
      if (resendKey) await sendResend(resendKey, mail);
      else if (brevoKey) await sendBrevo(brevoKey, mail);
      else await this.transport!.sendMail({ ...mail, from: env.smtp.from || from });
    } catch (e) {
      this.log.error(`Gửi email tới ${to} thất bại: ${e instanceof Error ? e.message : e}`);
      throw e;
    }
    return true;
  }
}
