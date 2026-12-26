"use client";

import { createContext, useContext } from "react";
import type { Option } from "@clb/shared/blueprints/types";

/** Thông tin chung cho mọi ô nhập: site nào, danh sách mục để chọn liên kết, địa chỉ landing để xem trước ảnh cũ */
export type FormCtx = { site: string; siteUrl: string; relations: Record<string, Option[]> };

const Ctx = createContext<FormCtx>({ site: "", siteUrl: "", relations: {} });
export const FormProvider = Ctx.Provider;
export const useFormCtx = () => useContext(Ctx);

/** Ảnh cũ lưu đường dẫn tương đối (/schools/x.webp) nằm trên landing page → ghép tên miền để xem trước */
export const previewSrc = (value: string, siteUrl: string) => (value.startsWith("/") ? `${siteUrl}${value}` : value);
