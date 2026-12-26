import "server-only";
import { cache } from "react";
import type { I18nText } from "@clb/shared/domain/roles";
import { loadBundle } from "./load-bundle";

/**
 * Nội dung website theo đúng blueprint (shared/src/blueprints/clb.ts), đọc từ API.
 * Mục nào chưa nhập trong trang quản trị thì là rỗng — trang tự bỏ khối đó hoặc dùng chữ mặc định.
 */
export type LinkItem = { label: I18nText; href: string };
export type SiteInfo = {
  name: I18nText; tagline: I18nText; logo: string; email: string; phone: string; address: I18nText;
  socials: { name: string; url: string }[]; menu: LinkItem[]; footerNote: I18nText; policyLinks: LinkItem[];
};
export type Home = {
  banners: { title: I18nText; subtitle: I18nText; image: string; cta: LinkItem }[];
  intro: { title: I18nText; body: I18nText; image: string };
  stats: { value: number; suffix: string; label: I18nText }[];
  stories: { name: string; club: I18nText; quote: I18nText; photo: string }[];
  joinCta: { title: I18nText; body: I18nText };
  portfolioImage: string;
};
export type About = { mission: I18nText; vision: I18nText; values: { title: I18nText; body: I18nText }[]; structure: { title: I18nText; body: I18nText }[] };
export type Sponsor = { name: I18nText; logo: string; intro: I18nText; role: I18nText; website: string };
export type NewsItem = { slug: string; title: I18nText; kind: string; date: string; cover: string; summary: I18nText; body: I18nText };
export type Partner = { slug: string; name: I18nText; kind: string; logo: string; description: I18nText; website: string };

const blank: I18nText = { vi: "", en: "" };
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const i18n = (v: unknown): I18nText => ({ ...blank, ...(obj(v) as Partial<I18nText>) });
const str = (v: unknown) => (typeof v === "string" ? v : "");
const link = (v: unknown): LinkItem => ({ label: i18n(obj(v).label), href: str(obj(v).href) });

const bundle = cache(loadBundle);
const single = async (key: string) => obj((await bundle()).singletons[key]);

export async function getSite(): Promise<SiteInfo> {
  const s = await single("site");
  return {
    name: i18n(s.name), tagline: i18n(s.tagline), logo: str(s.logo), email: str(s.email), phone: str(s.phone), address: i18n(s.address),
    socials: list<{ name: string; url: string }>(s.socials).filter((x) => x?.url),
    menu: list(s.menu).map(link).filter((l) => l.href),
    footerNote: i18n(s.footerNote),
    policyLinks: list(s.policyLinks).map(link).filter((l) => l.href),
  };
}

export async function getHome(): Promise<Home> {
  const h = await single("home");
  const intro = obj(h.intro);
  const join = obj(h.joinCta);
  return {
    banners: list<Record<string, unknown>>(h.banners).map((b) => ({ title: i18n(b.title), subtitle: i18n(b.subtitle), image: str(b.image), cta: link(b.cta) })),
    intro: { title: i18n(intro.title), body: i18n(intro.body), image: str(intro.image) },
    stats: list<Record<string, unknown>>(h.stats).map((s) => ({ value: Number(s.value) || 0, suffix: str(s.suffix), label: i18n(s.label) })),
    stories: list<Record<string, unknown>>(h.stories).map((s) => ({ name: str(s.name), club: i18n(s.club), quote: i18n(s.quote), photo: str(s.photo) })),
    joinCta: { title: i18n(join.title), body: i18n(join.body) },
    portfolioImage: str(h.portfolioImage),
  };
}

export async function getAbout(): Promise<About> {
  const a = await single("about");
  const pair = (v: Record<string, unknown>) => ({ title: i18n(v.title), body: i18n(v.body) });
  return { mission: i18n(a.mission), vision: i18n(a.vision), values: list<Record<string, unknown>>(a.values).map(pair), structure: list<Record<string, unknown>>(a.structure).map(pair) };
}

export async function getSponsor(): Promise<Sponsor> {
  const s = await single("sponsor");
  return { name: i18n(s.name), logo: str(s.logo), intro: i18n(s.intro), role: i18n(s.role), website: str(s.website) };
}

export async function getPolicy(): Promise<{ updated: string; body: I18nText }> {
  const p = await single("policy");
  return { updated: str(p.updated), body: i18n(p.body) };
}

/** Tin tức, mới nhất trước */
export async function getNews(): Promise<NewsItem[]> {
  const rows = list<Record<string, unknown>>((await bundle()).collections.news);
  return rows
    .map((n) => ({ slug: str(n.slug), title: i18n(n.title), kind: str(n.kind), date: str(n.date), cover: str(n.cover), summary: i18n(n.summary), body: i18n(n.body) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPartners(): Promise<Partner[]> {
  const rows = list<Record<string, unknown>>((await bundle()).collections.partners);
  return rows.map((p) => ({ slug: str(p.slug), name: i18n(p.name), kind: str(p.kind), logo: str(p.logo), description: i18n(p.description), website: str(p.website) }));
}
