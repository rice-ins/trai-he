import { z, type ZodType } from "zod";
import type { Field, Fields } from "./types";

/**
 * Sinh zod schema từ blueprint để kiểm tra dữ liệu khi Lưu / khi nhận form.
 * Object giữ lại cả trường lạ (looseObject) để không làm mất dữ liệu cũ chưa khai báo.
 */
/** Dữ liệu cũ có thể lưu null cho ô bỏ trống → coi như rỗng */
const orEmpty = (schema: ZodType, empty: unknown) => z.preprocess((v) => v ?? empty, schema);

/** Giá trị thay cho null/thiếu: undefined → để .default() của schema tự điền */
function emptyFor(field: Field): unknown {
  switch (field.kind) {
    case "list":
    case "multiselect":
      return [];
    case "relation":
      return field.multiple ? [] : "";
    case "object":
      return {};
    case "checkbox":
    case "number":
    case "select":
      return undefined;
    default:
      return "";
  }
}

export function fieldToZod(field: Field): ZodType {
  return orEmpty(baseZod(field), emptyFor(field));
}

function baseZod(field: Field): ZodType {
  switch (field.kind) {
    case "text": {
      let s = z.string();
      if (field.required) s = s.trim().min(1, `${field.label}: không được để trống`);
      if (field.pattern) s = s.regex(new RegExp(field.pattern.regex), field.pattern.message);
      return field.required ? s : z.union([s, z.literal("")]).default("");
    }
    case "url":
      return field.required
        ? z.string().url(`${field.label}: link không hợp lệ`)
        : z.union([z.string().url(`${field.label}: link không hợp lệ`), z.literal("")]).default("");
    case "number": {
      let n = field.integer ? z.number().int(`${field.label}: phải là số nguyên`) : z.number();
      if (field.min !== undefined) n = n.min(field.min, `${field.label}: tối thiểu ${field.min}`);
      if (field.max !== undefined) n = n.max(field.max, `${field.label}: tối đa ${field.max}`);
      return n.default(field.defaultValue ?? field.min ?? 0);
    }
    case "checkbox":
      return field.required
        ? z.literal(true, { error: `${field.label}: cần đồng ý` })
        : z.boolean().default(field.defaultValue ?? false);
    case "date":
      return field.required
        ? z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${field.label}: chọn ngày`)
        : z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]).default("");
    case "select": {
      // bỏ trống → giá trị mặc định (hoặc lựa chọn đầu tiên)
      const fallback = field.defaultValue ?? field.options[0]?.value ?? "";
      return z.preprocess((v) => (v === "" || v === undefined ? fallback : v), z.enum(field.options.map((o) => o.value) as [string, ...string[]]));
    }
    case "multiselect": {
      const item = field.options.length ? z.enum(field.options.map((o) => o.value) as [string, ...string[]]) : z.string().min(1);
      return field.required ? z.array(item).min(1, `${field.label}: chọn ít nhất 1`) : z.array(item).default([]);
    }
    case "relation":
      return field.multiple ? z.array(z.string()).default([]) : z.string().default("");
    case "image":
    case "file":
      return z.string().nullish().transform((v) => v ?? "");
    case "object":
      return fieldsToZod(field.fields);
    case "list":
      return z.array(fieldToZod(field.of)).default([]);
  }
}

export const fieldsToZod = (fields: Fields) =>
  z.looseObject(Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, fieldToZod(f)])));

/** Giá trị rỗng ban đầu cho 1 trường (khi tạo mục mới / thêm dòng) */
export function emptyValue(field: Field): unknown {
  switch (field.kind) {
    case "number": return field.defaultValue ?? 0;
    case "checkbox": return field.defaultValue ?? false;
    case "select": return field.defaultValue ?? field.options[0]?.value ?? "";
    case "multiselect": return [];
    case "relation": return field.multiple ? [] : "";
    case "object": return emptyObject(field.fields);
    case "list": return [];
    default: return "";
  }
}
export const emptyObject = (fields: Fields) => Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, emptyValue(f)]));
