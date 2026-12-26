/**
 * Khung bọc nội dung — luôn hiển thị ngay từ HTML server trả về.
 * (Trước đây ẩn tới khi cuộn tới: máy chậm, công cụ tìm kiếm, ảnh xem trước link thấy khoảng trống.
 *  Chuyển động của trang dồn vào một khoảnh khắc duy nhất ở hero — xem animate-rise trong globals.css.)
 */
export function Reveal({ children, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return <div className={className}>{children}</div>;
}
