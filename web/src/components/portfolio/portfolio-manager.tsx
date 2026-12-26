"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Plus } from "lucide-react";
import { PORTFOLIO_CATEGORIES, PORTFOLIO_CATEGORY_LABELS, PORTFOLIO_LABELS } from "@clb/shared/domain/portfolio";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { Portfolio, PortfolioItem, Share } from "@/lib/account/portfolio";
import { cn } from "@/lib/utils/cn";
import { actItem, addLink, deleteItem, removeEvidence, saveItem, saveShare, setPublic } from "@/app/(site)/[locale]/portfolio-actions";
import { Alert, Field, inputClass, outlineButton, primaryButton } from "@/components/account/form-bits";
import { day } from "@/components/projects/project-card";

type T = Dictionary["portfolio"];
type Result = { ok: true; token?: string } | { ok: false; code: string };
const tone: Record<string, string> = {
  draft: "bg-sand text-coal-700", self_declared: "bg-sand text-coal-800", submitted: "bg-gold-100 text-gold-700", under_review: "bg-gold-100 text-gold-700", verified: "bg-green-100 text-green-800", rejected: "bg-red-50 text-red-700", revision: "bg-amber-100 text-amber-800",
};

/** Chạy 1 thao tác, giữ lỗi để hiện, xong thì làm mới dữ liệu */
function useRun(t: T) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Result>, after?: () => void) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) return setError(t.errors[r.code] ?? t.errors.server);
      after?.();
      router.refresh();
    });
  return { run, error, setError, pending };
}

export function PortfolioManager({ data, locale, t }: { data: Portfolio; locale: Locale; t: T }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-6">
      <SharePanel share={data.share} count={data.items.filter((i) => i.visibility === "public" && i.shareable).length} locale={locale} t={t} />
      {adding ? (
        <div className="rounded-card border border-line bg-white p-6 shadow-soft">
          <ItemForm data={data} item={null} locale={locale} t={t} done={() => setAdding(false)} />
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={`${primaryButton} gap-2`}>
          <Plus className="size-4" aria-hidden /> {t.add}
        </button>
      )}
      {data.items.length === 0 && !adding && <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.empty}</p>}
      {PORTFOLIO_CATEGORIES.map((c) => {
        const list = data.items.filter((i) => i.category === c);
        return (
          list.length > 0 && (
            <section key={c}>
              <h2 className="mb-3 text-lg font-semibold text-coal-900">{PORTFOLIO_CATEGORY_LABELS[c][locale]}</h2>
              <ul className="space-y-4">
                {list.map((i) => (
                  <ItemCard key={i.id} item={i} data={data} locale={locale} t={t} />
                ))}
              </ul>
            </section>
          )
        );
      })}
    </div>
  );
}

function SharePanel({ share, count, locale, t }: { share: Share; count: number; locale: Locale; t: T }) {
  const { run, error, pending } = useRun(t);
  const [copied, setCopied] = useState(false);
  const path = `/${locale}/ho-so/${share.token}`;
  const save = (patch: Partial<Share> & { renew?: boolean }) => run(() => saveShare({ ...share, ...patch }));
  const toggle = (key: "show_school" | "show_bio" | "show_clubs", label: string) => (
    <label className="flex items-center gap-2 text-sm text-coal-800">
      <input type="checkbox" checked={share[key]} disabled={pending} onChange={(e) => save({ [key]: e.target.checked })} className="size-4 accent-coal-900" /> {label}
    </label>
  );
  return (
    <section className="rounded-card border border-line bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-coal-900">{t.shareTitle}</h2>
      <p className="mt-1 text-sm text-muted">{share.enabled ? t.shareOn : t.shareOff}</p>
      {share.enabled && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-3">
            <a href={path} target="_blank" rel="noopener noreferrer" className={outlineButton}>
              {t.open}
            </a>
            <button type="button" className={outlineButton} onClick={() => navigator.clipboard.writeText(window.location.origin + path).then(() => setCopied(true))}>
              {copied ? t.copied : t.copy}
            </button>
            <button type="button" disabled={pending} className={outlineButton} onClick={() => window.confirm(t.confirmRenew) && save({ renew: true })}>
              {t.renew}
            </button>
          </div>
          <div className="space-y-2">
            {toggle("show_school", t.showSchool)}
            {toggle("show_bio", t.showBio)}
            {toggle("show_clubs", t.showClubs)}
          </div>
          <p className="text-sm font-medium text-coal-900">{t.publicCount.replace("{n}", String(count))}</p>
        </div>
      )}
      <button type="button" disabled={pending} className={`${outlineButton} mt-4`} onClick={() => save({ enabled: !share.enabled })}>
        {share.enabled ? t.disable : t.enable}
      </button>
      {error && <Alert>{error}</Alert>}
    </section>
  );
}

function ItemForm({ data, item, locale, t, done }: { data: Portfolio; item: PortfolioItem | null; locale: Locale; t: T; done: () => void }) {
  const [v, setV] = useState({
    category: item?.category ?? "", title: item?.title ?? "", role: item?.role ?? "", description: item?.description ?? "", start_date: item?.start_date ?? "", end_date: item?.end_date ?? "",
    club_id: item?.club?.id ?? (data.clubs.length === 1 ? data.clubs[0].id : ""), project_id: item?.project_id ?? "", event_id: item?.event_id ?? "",
  });
  const { run, error, pending } = useRun(t);
  const id = item?.id ?? "new";
  const bind = (k: keyof typeof v) => ({ id: `${id}-${k}`, value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value }), className: inputClass });
  const options = (list: { id: string; name: { vi: string; en: string } }[]) => (
    <>
      <option value="">{t.none}</option>
      {list.map((x) => (
        <option key={x.id} value={x.id}>
          {pick(x.name, locale)}
        </option>
      ))}
    </>
  );
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveItem(item?.id ?? "", v), done);
      }}
    >
      <Field id={`${id}-category`} label={t.category}>
        <select required {...bind("category")}>
          <option value="" disabled />
          {PORTFOLIO_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {PORTFOLIO_CATEGORY_LABELS[c][locale]}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`${id}-title`} label={t.itemTitle}>
        <input required maxLength={200} {...bind("title")} />
      </Field>
      <Field id={`${id}-role`} label={t.role} className="sm:col-span-2">
        <input maxLength={200} {...bind("role")} />
      </Field>
      <Field id={`${id}-description`} label={t.description} className="sm:col-span-2">
        <textarea rows={4} maxLength={5000} {...bind("description")} />
      </Field>
      <Field id={`${id}-start_date`} label={t.start}>
        <input type="date" {...bind("start_date")} />
      </Field>
      <Field id={`${id}-end_date`} label={t.end}>
        <input type="date" {...bind("end_date")} />
      </Field>
      <Field id={`${id}-club_id`} label={t.club} hint={t.clubHint} className="sm:col-span-2">
        <select {...bind("club_id")}>{options(data.clubs)}</select>
      </Field>
      {data.projects.length > 0 && (
        <Field id={`${id}-project_id`} label={t.project}>
          <select {...bind("project_id")}>{options(data.projects)}</select>
        </Field>
      )}
      {data.events.length > 0 && (
        <Field id={`${id}-event_id`} label={t.event}>
          <select {...bind("event_id")}>{options(data.events)}</select>
        </Field>
      )}
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button disabled={pending} className={primaryButton}>
          {t.save}
        </button>
        <button type="button" onClick={done} className={outlineButton}>
          {t.cancel}
        </button>
      </div>
      {error && (
        <div className="sm:col-span-2">
          <Alert>{error}</Alert>
        </div>
      )}
    </form>
  );
}

function ItemCard({ item: i, data, locale, t }: { item: PortfolioItem; data: Portfolio; locale: Locale; t: T }) {
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState<{ url: string; name: string } | null>(null);
  const { run, error, setError, pending } = useRun(t);
  const upload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return setError(t.errors.file);
    const body = new FormData();
    body.append("file", file);
    run(async () => {
      const res = await fetch(`/api/me/portfolio/${i.id}/evidence`, { method: "POST", body });
      return res.ok ? { ok: true } : { ok: false, code: "file" };
    });
  };
  if (editing)
    return (
      <li className="rounded-card border border-line bg-white p-6 shadow-soft">
        <ItemForm data={data} item={i} locale={locale} t={t} done={() => setEditing(false)} />
      </li>
    );
  const period = [day(i.start_date, locale), day(i.end_date, locale)].filter(Boolean).join(" – ");
  return (
    <li className="rounded-card border border-line bg-white p-6 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-coal-900">{i.title}</h3>
          <p className="text-sm text-muted">{[i.role, period, i.club && pick(i.club.name, locale)].filter(Boolean).join(" · ")}</p>
        </div>
        <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", tone[i.status])}>
          {i.status === "verified" && <BadgeCheck className="size-3.5" aria-hidden />} {PORTFOLIO_LABELS[i.status][locale]}
        </span>
      </div>
      {i.description && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-coal-700">{i.description}</p>}
      {i.status === "verified" && (
        <p className="mt-2 text-xs text-muted">
          {i.source ? t.auto : `${t.verifiedBy}: ${i.verified_by}`} · {day(i.verified_at?.slice(0, 10) ?? "", locale)}
        </p>
      )}
      {i.last_comment && (i.status === "revision" || i.status === "rejected") && (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">{t.reviewNote}</p>
          <p className="mt-1 whitespace-pre-line">{i.last_comment}</p>
        </div>
      )}
      {!i.source && (
        <div className="mt-4 text-sm">
          <p className="font-semibold text-coal-900">{t.evidence}</p>
          <ul className="mt-1 space-y-1">
            {i.evidence.map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-coal-800 underline">
                  {e.name}
                </a>
                {i.editable && (
                  <button type="button" disabled={pending} onClick={() => run(() => removeEvidence(i.id, e.id))} className="shrink-0 text-xs font-medium text-muted hover:text-red-700">
                    {t.removeEvidence}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {i.editable && (
            <>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className={`${outlineButton} cursor-pointer`}>
                  {t.addFile}
                  <input type="file" className="sr-only" disabled={pending} onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
                </label>
                <button type="button" onClick={() => setLink(link ? null : { url: "", name: "" })} className={outlineButton}>
                  {t.addLink}
                </button>
              </div>
              {link && (
                <form
                  className="mt-3 grid gap-3 sm:grid-cols-[1.5fr_1fr_auto]"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(() => addLink(i.id, link.url, link.name), () => setLink(null));
                  }}
                >
                  <input type="url" required aria-label={t.linkUrl} placeholder={t.linkUrl} value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} className={inputClass} />
                  <input aria-label={t.linkName} placeholder={t.linkName} maxLength={200} value={link.name} onChange={(e) => setLink({ ...link, name: e.target.value })} className={inputClass} />
                  <button disabled={pending} className={outlineButton}>
                    {t.save}
                  </button>
                </form>
              )}
              <p className="mt-2 text-xs text-muted">{t.evidenceNote}</p>
            </>
          )}
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4 empty:hidden">
        {i.actions.includes("submit") && (
          <button type="button" disabled={pending} onClick={() => run(() => actItem(i.id, "submit"))} className={`${primaryButton} h-10 px-5 text-sm`}>
            {t.submit}
          </button>
        )}
        {i.actions.includes("declare") && (
          <button type="button" disabled={pending} onClick={() => run(() => actItem(i.id, "declare"))} className={outlineButton}>
            {t.declare}
          </button>
        )}
        {i.editable && (
          <button type="button" onClick={() => setEditing(true)} className={outlineButton}>
            {t.edit}
          </button>
        )}
        {i.actions.includes("withdraw") && (
          <button type="button" disabled={pending} onClick={() => window.confirm(t.confirmWithdraw) && run(() => actItem(i.id, "withdraw"))} className={outlineButton}>
            {t.withdraw}
          </button>
        )}
        {(i.status === "draft" || i.status === "self_declared") && (
          <button type="button" disabled={pending} onClick={() => window.confirm(t.confirmRemove) && run(() => deleteItem(i.id))} className="text-sm font-medium text-muted hover:text-red-700">
            {t.remove}
          </button>
        )}
        {i.shareable && (
          <label className="ml-auto flex items-center gap-2 text-sm text-coal-800">
            <input type="checkbox" checked={i.visibility === "public"} disabled={pending} onChange={(e) => run(() => setPublic(i.id, e.target.checked))} className="size-4 accent-coal-900" /> {t.makePublic}
          </label>
        )}
      </div>
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
    </li>
  );
}
