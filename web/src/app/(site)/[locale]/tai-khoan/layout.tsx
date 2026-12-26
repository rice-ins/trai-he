import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getMe } from "@/lib/account/session";
import { signOutMember } from "../account-actions";
import { Container } from "@/components/ui/container";
import { AccountNav } from "@/components/account/account-nav";

export const metadata = { robots: { index: false } };

/** Khung khu vực thành viên: menu bên trái + nội dung. Chưa đăng nhập → trang đăng nhập (getMe) */
export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]/tai-khoan">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account.area;
  const me = await getMe(locale);
  const base = `/${locale}/tai-khoan`;
  const signOut = (
    <form action={signOutMember.bind(null, locale)}>
      <button className="rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-muted hover:text-coal-900 lg:px-4">{t.signOut}</button>
    </form>
  );

  if (!me) {
    return (
      <main className="bg-sand">
        <Container className="max-w-xl py-20 text-center">
          <h1 className="text-2xl font-semibold text-coal-900">{t.noProfile}</h1>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/admin" className="inline-flex h-11 items-center rounded-full bg-coal-900 px-6 text-sm font-semibold text-white hover:bg-coal-800">
              {t.toAdmin}
            </Link>
            {signOut}
          </div>
        </Container>
      </main>
    );
  }

  return (
    <main className="bg-sand">
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-8 py-10 print:block print:p-0 lg:grid-cols-[15rem_minmax(0,1fr)] lg:py-14">
        <aside className="min-w-0 print:hidden">
          <p className="mb-3 hidden px-4 text-xs font-semibold tracking-[0.16em] text-muted uppercase lg:block">{t.title}</p>
          <AccountNav
            label={t.title}
            signOut={signOut}
            items={[
              { href: base, label: t.overview },
              { href: `${base}/ho-so`, label: t.profile },
              { href: `${base}/ho-so-nang-luc`, label: t.portfolio },
              { href: `${base}/cau-lac-bo`, label: t.clubs },
              { href: `${base}/du-an`, label: t.projects },
              { href: `${base}/nhiem-vu`, label: t.tasks },
              { href: `${base}/su-kien`, label: t.events },
              { href: `${base}/thu-vien`, label: t.loans },
              { href: `${base}/thong-bao`, label: t.notifications, badge: me.unread },
              { href: `${base}/cai-dat`, label: t.settings },
            ]}
          />
        </aside>
        <div className="min-w-0">{children}</div>
      </Container>
    </main>
  );
}
