import { ACTIVITY } from "./site";
import { NEWS } from "./articles";
import { EVENTS, PROJECTS } from "./activities";
import { BOARDS, CLUBS } from "./clubs";
import { CATEGORIES, ITEMS } from "./library";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();

/** Trả lời thay API ở bản xem thử, cùng hình dạng dữ liệu với API thật. Không có → undefined (trang dùng giá trị rỗng / 404) */
export function demoResponse(path: string): unknown {
  const url = new URL(path, "http://demo");
  const parts = url.pathname.split("/").slice(3).map(decodeURIComponent); // bỏ "", "api", "v1"
  const [kind, id, sub] = parts;
  const club = url.searchParams.get("club");
  const ofClub = <T extends { club: { slug: string } | null }>(rows: T[]) => (club ? rows.filter((r) => r.club?.slug === club) : rows);
  if (kind === "sites" && sub === "content") return { singletons: ACTIVITY.singletons, collections: { news: NEWS, partners: ACTIVITY.partners } };
  if (kind === "clubs") {
    if (!id) return CLUBS;
    const c = CLUBS.find((x) => x.slug === id);
    return c && { ...c, board: BOARDS[c.slug] };
  }
  if (kind === "projects") return id ? PROJECTS.find((p) => p.project_code.toLowerCase() === id.toLowerCase()) : ofClub(PROJECTS);
  if (kind === "events") return id ? EVENTS.find((e) => e.event_code.toLowerCase() === id.toLowerCase()) : ofClub(EVENTS);
  if (kind === "advisors") return ACTIVITY.advisors;
  if (kind === "library") {
    if (id) return ITEMS.find((i) => i.id === id);
    const get = (k: string) => url.searchParams.get(k) ?? "";
    const words = fold(get("q")).split(/\s+/).filter(Boolean);
    const category = CATEGORIES.find((c) => c.id === get("category"));
    const items = ITEMS.filter(
      (i) =>
        words.every((w) => fold([i.title, ...i.authors, ...i.topics].join(" ")).includes(w)) && (!get("kind") || i.kind === get("kind")) && (!get("category") || i.category?.vi === category?.name.vi) &&
        (!get("topic") || i.topics.includes(get("topic"))) && (!get("author") || i.authors.includes(get("author"))),
    );
    return { items, total: items.length, page: 1, pages: 1, categories: CATEGORIES, topics: [...new Set(ITEMS.flatMap((i) => i.topics))].sort((a, b) => a.localeCompare(b, "vi")) };
  }
  return undefined;
}
