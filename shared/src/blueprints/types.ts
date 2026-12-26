/**
 * Blueprint = mô tả nội dung của website.
 * Một chỗ khai báo dùng cho cả: form trong trang quản trị + kiểm tra dữ liệu khi Lưu.
 */
export type Option = { value: string; label: string };

type Base = { label: string; description?: string };

export type Field =
  | (Base & { kind: "text"; multiline?: boolean; required?: boolean; pattern?: { regex: string; message: string } })
  | (Base & { kind: "url"; required?: boolean })
  | (Base & { kind: "number"; integer?: boolean; defaultValue?: number; min?: number; max?: number })
  /** `required`: phải tích (vd ô đồng ý điều khoản) */
  | (Base & { kind: "checkbox"; defaultValue?: boolean; required?: boolean })
  | (Base & { kind: "date"; required?: boolean })
  | (Base & { kind: "select"; options: Option[]; defaultValue?: string })
  /** `required`: chọn ít nhất 1. `options` rỗng = giá trị tự do (vd ngày của sự kiện, kiểm tra ở API) */
  | (Base & { kind: "multiselect"; options: Option[]; required?: boolean })
  /** chọn 1 mục của collection khác (lưu slug) */
  | (Base & { kind: "relation"; collection: string; multiple?: boolean })
  | (Base & { kind: "image" })
  | (Base & { kind: "file" })
  | (Base & { kind: "object"; fields: Fields })
  /** `itemLabel`: tên trường con dùng làm nhãn từng dòng (vd "title") */
  | (Base & { kind: "list"; of: Field; itemLabel?: string });

export type Fields = Record<string, Field>;

export type CollectionDef = {
  label: string;
  /** trường hiển thị làm tên mục trong danh sách */
  titleField: string;
  /** các trường hiện thêm ở cột danh sách */
  columns?: string[];
  fields: Fields;
};

export type SingletonDef = { label: string; fields: Fields };

export type Blueprint = {
  name: string;
  singletons: Record<string, SingletonDef>;
  collections: Record<string, CollectionDef>;
  /** các form landing page gửi về (vd register, partner) — kiểm tra trước khi lưu */
  forms: Record<string, { label: string; fields: Fields }>;
  /** nhóm menu trái của trang quản trị */
  nav: { label: string; items: string[] }[];
};
