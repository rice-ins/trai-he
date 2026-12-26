import ExcelJS from "exceljs";
import type { Response } from "express";

export type Column = { header: string; width?: number };
export type Sheet = { name: string; columns: Column[]; rows: unknown[][] };

/** Ô bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức → thêm dấu nháy để luôn là chữ */
const safe = (v: unknown) => (v == null ? "" : typeof v === "number" ? v : /^[=+\-@\t\r]/.test(String(v)) ? `'${v}` : String(v));

/** Trả file Excel cho trình duyệt (dùng chung cho mọi danh sách và báo cáo) */
export async function sendExcel(res: Response, filename: string, sheets: Sheet[]) {
  const wb = new ExcelJS.Workbook();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.replace(/[*?:\\/[\]]/g, " ").slice(0, 31));
    ws.columns = s.columns.map((c) => ({ header: c.header, width: c.width ?? 20 }));
    ws.getRow(1).font = { bold: true };
    for (const r of s.rows) ws.addRow(r.map(safe));
  }
  res.setHeader("content-type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("content-disposition", `attachment; filename="${filename}"`);
  res.setHeader("cache-control", "private, no-store");
  res.end(Buffer.from(await wb.xlsx.writeBuffer()));
}

/** Ngày giờ theo giờ Việt Nam cho file xuất và email */
export const vnTime = (d: Date | string | null | undefined) => (d ? new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }) : "");
