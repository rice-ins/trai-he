import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { apiMaybe, apiPage } from "@/quan-tri/lib/api";
import type { EventDetail, EventOptions } from "@/quan-tri/lib/data/events";
import { EventForm } from "@/quan-tri/components/admin/event-form";

export const metadata = { title: "Sửa sự kiện" };

export default async function EventEditPage({ params }: PageProps<"/admin/su-kien/[id]/sua">) {
  const { id } = await params;
  const ev = await apiPage<EventDetail>(`/api/events/${encodeURIComponent(id)}`);
  if (!ev.can.edit) notFound();
  // người phụ trách không phải ban chủ nhiệm thì không lấy được danh sách người → chỉ giữ chính mình
  const options = (await apiMaybe<EventOptions>("/api/events/options", { query: { club: ev.club.id } })) ?? { clubs: [], projects: [], people: [] };
  const people = ev.owner && !options.people.some((p) => p.id === ev.owner!.id) ? [ev.owner, ...options.people] : options.people;
  return (
    <main className="space-y-6">
      <div>
        <Link href={`/admin/su-kien/${ev.id}`} className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> {ev.event_code}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Sửa: {ev.name.vi}</h1>
      </div>
      <EventForm event={ev} options={{ ...options, people }} club={ev.club.id} />
    </main>
  );
}
