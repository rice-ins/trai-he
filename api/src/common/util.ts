import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { Request } from "express";
import { Types } from "mongoose";
import { env } from "../env";
import type { ZodType, z } from "zod";

/** Bản ghi gửi ra API: _id → id (chuỗi), bỏ __v. ObjectId / Date tự thành chuỗi khi JSON hoá. */
export function out<T extends { _id: unknown }>(doc: T): Omit<T, "_id"> & { id: string } {
  const { _id, ...rest } = doc as T & { __v?: unknown };
  delete (rest as { __v?: unknown }).__v;
  return { id: String(_id), ...rest };
}
export const outAll = <T extends { _id: unknown }>(docs: T[]) => docs.map(out);

/** Chuỗi id từ URL → ObjectId; sai định dạng = không tồn tại (404) */
export function oid(id: unknown): Types.ObjectId {
  if (typeof id !== "string" || !Types.ObjectId.isValid(id)) throw new NotFoundException("Không tìm thấy");
  return new Types.ObjectId(id);
}
export const oidOrNull = (id: unknown) => (id ? oid(id) : null);

/** Kiểm tra dữ liệu bằng zod; sai → 400 kèm lỗi đầu tiên (tiếng Việt, như form hiển thị) */
export function parse<S extends ZodType>(schema: S, input: unknown, withPath = false): z.output<S> {
  const r = schema.safeParse(input ?? {});
  if (r.success) return r.data;
  const first = r.error.issues[0];
  const msg = first?.message ?? "Dữ liệu chưa hợp lệ";
  throw new BadRequestException(withPath ? `${first?.path.join(" › ") || "Dữ liệu"}: ${msg}` : msg);
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Câu báo sau khi mời 1 email (kết quả của AuthService.ensureAccount) */
export const inviteNote = (invited: boolean, mailed: boolean) =>
  !invited ? "" : mailed ? " Người mới sẽ nhận email để đặt mật khẩu." : " Chưa gửi được email mời (kiểm tra cấu hình gửi email của API) — người này có thể vào trang đăng nhập, bấm “Quên mật khẩu?” khi email đã hoạt động.";

/** Mã lỗi trùng khoá duy nhất của MongoDB */
export const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;

/**
 * IP của khách. Chỉ tin header x-client-ip khi lời gọi đến từ server của web (kèm x-web-secret đúng, hoặc `trusted`);
 * còn lại lấy req.ip — Express tính theo TRUST_PROXY nên khách không tự đặt x-forwarded-for để né giới hạn được.
 */
export function clientIp(req: Request, trusted = false) {
  const fromWeb = trusted || (!!env.webSecret && req.headers["x-web-secret"] === env.webSecret);
  const sent = String(req.headers["x-client-ip"] ?? "").trim();
  return (fromWeb && sent) || req.ip || req.socket.remoteAddress || "unknown";
}

/** "2027-01-20" → "20/01/2027" (chữ tiếng Việt trong thông báo, email) */
export const dmy = (d: string | null | undefined) => (d ? d.split("-").reverse().join("/") : "");
