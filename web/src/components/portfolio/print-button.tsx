"use client";

/** Mở cửa sổ in của trình duyệt (chọn "Lưu thành PDF" để có file PDF) */
export function PrintButton({ label, className }: { label: string; className: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      {label}
    </button>
  );
}
