import { BadgeCheck } from "lucide-react";
import { PORTFOLIO_CATEGORIES, PORTFOLIO_CATEGORY_LABELS } from "@clb/shared/domain/portfolio";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { SharedPortfolio } from "@/lib/account/portfolio";
import { day } from "@/components/projects/project-card";

/** Bản trình bày hồ sơ năng lực: dùng cho trang chia sẻ và bản in / PDF. Không có thông tin liên hệ và minh chứng */
export function PortfolioSheet({ data, locale, t, brand }: { data: SharedPortfolio; locale: Locale; t: Dictionary["portfolio"]; brand: string }) {
  return (
    <article className="rounded-card border border-line bg-white p-7 shadow-soft sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="border-b-2 border-gold-500 pb-6">
        <p className="text-sm font-semibold text-gold-700">
          {t.title} · {brand}
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-coal-900 sm:text-4xl">{data.full_name}</h1>
        {data.school && <p className="mt-1 text-coal-700">{data.school}</p>}
        {data.bio && <p className="mt-4 max-w-2xl leading-relaxed whitespace-pre-line text-coal-700">{data.bio}</p>}
      </header>
      {data.clubs.length > 0 && (
        <section className="mt-7 break-inside-avoid">
          <h2 className="text-xl font-semibold text-coal-900">{t.clubsJoined}</h2>
          <ul className="mt-2 list-inside list-disc text-coal-700">
            {data.clubs.map((c) => (
              <li key={c.vi}>{pick(c, locale)}</li>
            ))}
          </ul>
        </section>
      )}
      {PORTFOLIO_CATEGORIES.map((c) => {
        const list = data.items.filter((i) => i.category === c);
        return (
          list.length > 0 && (
            <section key={c} className="mt-7">
              <h2 className="text-xl font-semibold text-coal-900">{PORTFOLIO_CATEGORY_LABELS[c][locale]}</h2>
              <ul className="mt-3 divide-y divide-line">
                {list.map((i) => (
                  <li key={i.id} className="break-inside-avoid py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-semibold text-coal-900">{i.title}</h3>
                      <span className={i.verified ? "inline-flex items-center gap-1 text-sm font-semibold text-green-800" : "text-sm text-muted"}>
                        {i.verified && <BadgeCheck className="size-4" aria-hidden />}
                        {i.verified ? `${t.verified} · ${day(i.verified_at?.slice(0, 10) ?? "", locale)}` : t.selfDeclared}
                      </span>
                    </div>
                    <p className="text-sm text-muted">{[i.role, [day(i.start_date, locale), day(i.end_date, locale)].filter(Boolean).join(" – "), i.club && pick(i.club, locale)].filter(Boolean).join(" · ")}</p>
                    {i.description && <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-coal-700">{i.description}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
    </article>
  );
}
