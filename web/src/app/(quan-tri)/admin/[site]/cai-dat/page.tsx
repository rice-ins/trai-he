import { notFound } from "next/navigation";
import { requireSite } from "@/quan-tri/lib/data/session";
import { SettingsForm } from "@/quan-tri/components/admin/settings-form";

export const metadata = { title: "Cài đặt site" };

export default async function SettingsPage({ params }: PageProps<"/admin/[site]/cai-dat">) {
  const { site: slug } = await params;
  const { site, role } = await requireSite(slug);
  if (role !== "owner") notFound();
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Cài đặt site</h1>
      <SettingsForm site={site} />
    </main>
  );
}
