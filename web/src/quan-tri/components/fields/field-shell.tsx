/** Khung một ô nhập: nhãn + mô tả + nội dung */
export function FieldShell({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-coal-900">{label}</p>
      {description && <p className="-mt-1 text-xs text-coal-500">{description}</p>}
      {children}
    </div>
  );
}
