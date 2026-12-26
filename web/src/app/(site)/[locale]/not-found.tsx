import Link from "next/link";
import { Container } from "@/components/ui/container";

/** Trang không tồn tại (not-found không nhận được ngôn ngữ từ đường dẫn → hiện cả hai) */
export default function NotFound() {
  return (
    <main>
      <Container className="py-28 text-center">
        <p className="text-sm font-semibold tracking-widest text-gold-600">404</p>
        <h1 className="mt-3 text-3xl font-semibold text-coal-900">Không tìm thấy trang · Page not found</h1>
        <Link href="/" className="mt-8 inline-flex h-11 items-center rounded-full bg-coal-900 px-6 text-sm font-semibold text-white hover:bg-coal-800">
          Về trang chủ · Back to home
        </Link>
      </Container>
    </main>
  );
}
