import Link from "next/link";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { NewsItem } from "@/lib/content/get";
import { formatDay } from "@/lib/utils/text";

/** Thẻ tin tức: ảnh bìa, loại tin, ngày, tiêu đề, tóm tắt */
export function NewsCard({ item, locale, t }: { item: NewsItem; locale: Locale; t: Dictionary }) {
  const summary = pick(item.summary, locale);
  return (
    <li className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white shadow-soft transition-shadow hover:shadow-lift">
      {item.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.cover} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div aria-hidden className="aspect-[16/9] w-full bg-coal-900 bg-dots" />
      )}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-semibold tracking-wide text-gold-600 uppercase">
          {t.news.kinds[item.kind] ?? item.kind}
          <span className="mx-2 text-coal-300">·</span>
          <time dateTime={item.date} className="font-medium tracking-normal text-muted normal-case">
            {formatDay(item.date, locale)}
          </time>
        </p>
        <h3 className="mt-2 text-lg leading-snug font-semibold text-coal-900">
          <Link href={`/${locale}/tin-tuc/${item.slug}`} className="after:absolute after:inset-0">
            {pick(item.title, locale)}
          </Link>
        </h3>
        {summary && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{summary}</p>}
      </div>
    </li>
  );
}
