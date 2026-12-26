import type { Dictionary } from "@/i18n";
import { Container } from "@/components/ui/container";
import { BrandMark } from "./brand-mark";

/** Cuối trang: tên CLB, thông điệp, đơn vị bảo trợ. Thông tin liên hệ / chính sách lấy từ CMS ở Đợt 1 */
export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="bg-coal-950 py-12 text-coal-100">
      <Container className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <div className="flex items-center gap-2.5">
            <BrandMark className="rounded-[10px] ring-1 ring-white/15" />
            <span className="text-sm font-bold tracking-wide text-white uppercase">{t.brand.name}</span>
          </div>
          <p className="mt-3 text-sm text-coal-300">{t.brand.club}</p>
          <p className="mt-1 text-sm text-gold-400">{t.brand.tagline.join(" ")}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">{t.sponsor.label}</p>
          <p className="mt-1 max-w-xs text-coal-300">{t.sponsor.name}</p>
        </div>
      </Container>
      <Container className="mt-10 border-t border-white/10 pt-6 text-xs text-coal-300">
        © {new Date().getFullYear()} {t.brand.name}. {t.footer.rights}
      </Container>
    </footer>
  );
}
