import type { Field, Fields, Option } from "./types";

/** Hàm viết tắt để khai báo blueprint gọn như Keystatic */
export const f = {
  text: (label: string, extra: Partial<Extract<Field, { kind: "text" }>> = {}): Field => ({ kind: "text", label, ...extra }),
  textarea: (label: string, description?: string): Field => ({ kind: "text", label, multiline: true, description }),
  url: (label: string, extra: Partial<Extract<Field, { kind: "url" }>> = {}): Field => ({ kind: "url", label, ...extra }),
  number: (label: string, extra: Partial<Extract<Field, { kind: "number" }>> = {}): Field => ({ kind: "number", label, integer: true, ...extra }),
  checkbox: (label: string, extra: Partial<Extract<Field, { kind: "checkbox" }>> = {}): Field => ({ kind: "checkbox", label, ...extra }),
  date: (label: string, required = false): Field => ({ kind: "date", label, required }),
  select: (label: string, options: Option[], defaultValue?: string): Field => ({ kind: "select", label, options, defaultValue }),
  multiselect: (label: string, options: Option[], extra: { required?: boolean; description?: string } = {}): Field => ({ kind: "multiselect", label, options, ...extra }),
  relation: (label: string, collection: string, multiple = false): Field => ({ kind: "relation", label, collection, multiple }),
  image: (label: string, description?: string): Field => ({ kind: "image", label, description }),
  file: (label: string, description?: string): Field => ({ kind: "file", label, description }),
  object: (label: string, fields: Fields): Field => ({ kind: "object", label, fields }),
  list: (label: string, of: Field, extra: { itemLabel?: string; description?: string } = {}): Field => ({ kind: "list", label, of, ...extra }),
  /** chữ song ngữ Việt – Anh, lưu { vi, en }; bản tiếng Anh trống thì trang công khai dùng tiếng Việt */
  i18n: (label: string, extra: { multiline?: boolean; required?: boolean; description?: string } = {}): Field => ({
    kind: "object",
    label,
    description: extra.description,
    fields: {
      vi: { kind: "text", label: "Tiếng Việt", multiline: extra.multiline, required: extra.required },
      en: { kind: "text", label: "English", multiline: extra.multiline },
    },
  }),
  /** danh sách dòng chữ (điểm nổi bật, ghi chú…) */
  lines: (label: string, itemLabel = "Dòng"): Field => ({ kind: "list", label, of: { kind: "text", label: itemLabel } }),
};

/** Giá trị để hiện trong bảng / nhãn: chữ song ngữ { vi, en } → bản tiếng Việt; còn lại đổi thành chuỗi */
export function plainText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "object") {
    const o = v as { vi?: unknown; en?: unknown };
    return typeof o.vi === "string" || typeof o.en === "string" ? String(o.vi || o.en || "") : "";
  }
  return String(v);
}
