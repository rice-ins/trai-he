"use client";

import { useRef, useState } from "react";
import { ImageUp, Paperclip, X } from "lucide-react";
import type { Field } from "@clb/shared/blueprints/types";
import { Button } from "@/quan-tri/components/ui/button";
import { isPdf, MAX_PDF_PAGES, pdfToImage } from "@/quan-tri/lib/pdf-to-image";
import { FieldShell } from "./field-shell";
import { previewSrc, useFormCtx } from "./form-context";

type F = Extract<Field, { kind: "image" | "file" }>;

/** Tải ảnh / file lên API (lưu trong MongoDB GridFS) và lưu URL công khai /files/media/…; vẫn cho dán link sẵn có. Ô ảnh nhận cả PDF: tự chuyển thành ảnh */
export function UploadField({ field, value, onChange }: { field: F; value: unknown; onChange: (v: string) => void }) {
  const { site, siteUrl } = useFormCtx();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const v = typeof value === "string" ? value : "";
  const isImage = field.kind === "image";

  async function upload(file: File) {
    setBusy(true);
    setError("");
    setNote("");
    if (isImage && isPdf(file)) {
      try {
        const { image, pages } = await pdfToImage(file);
        file = image;
        if (pages > MAX_PDF_PAGES) setNote(`PDF có ${pages} trang, chỉ lấy ${MAX_PDF_PAGES} trang đầu`);
      } catch (e) {
        setBusy(false);
        return setError((e as Error)?.name === "PasswordException" ? "PDF đang đặt mật khẩu, hãy bỏ mật khẩu rồi tải lại" : "Không đọc được file PDF này, hãy thử file khác hoặc chụp ảnh thư");
      }
    }
    const body = new FormData();
    body.append("file", file);
    try {
      // /api/* được Next.js chuyển tiếp sang API (kèm cookie đăng nhập)
      const res = await fetch(`/api/sites/${encodeURIComponent(site)}/media`, { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { path?: string; message?: string };
      if (!res.ok || !json.path) return setError(json.message ?? `Tải lên lỗi ${res.status}`);
      // lưu link đầy đủ để landing page (khác địa chỉ) hiển thị được
      onChange(`${window.location.origin}${json.path}`);
    } catch {
      setError("Không tải lên được, kiểm tra kết nối mạng");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FieldShell label={field.label} description={field.description}>
      <div className="flex items-start gap-3">
        {isImage && v && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewSrc(v, siteUrl)} alt="" className="size-20 shrink-0 rounded-lg border border-line bg-coal-100 object-contain" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input className="field" placeholder={isImage ? "Link ảnh hoặc tải ảnh / PDF lên" : "Link file hoặc tải file lên"} value={v} onChange={(e) => onChange(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
              {isImage ? <ImageUp className="size-3.5" /> : <Paperclip className="size-3.5" />}
              {busy ? "Đang tải…" : "Tải lên"}
            </Button>
            {v && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
                <X className="size-3.5" /> Xoá
              </Button>
            )}
          </div>
          {isImage && /\.pdf($|[?#])/i.test(v) && <p className="text-xs text-red-600">Link PDF không hiện được trên web. Hãy tải file PDF lên bằng nút Tải lên</p>}
          {note && <p className="text-xs text-muted">{note}</p>}
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        accept={isImage ? "image/*,.pdf,application/pdf" : undefined}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
          e.target.value = "";
        }}
      />
    </FieldShell>
  );
}
