import { clb } from "@clb/shared/blueprints/clb";
import { emptyObject } from "@clb/shared/blueprints/to-zod";
import { apiPage } from "@/quan-tri/lib/api";
import { MiniAction, UploadButton } from "@/quan-tri/components/admin/action-bar";
import { AdvisorForm, SponsorForm, type AdvisorRow } from "@/quan-tri/components/admin/riva-forms";
import { removeAdvisor } from "./actions";

export const metadata = { title: "Bảo trợ RIVA" };

/** Hồ sơ bảo trợ và cố vấn chuyên môn (UI22, RIVA01, RIVA02) */
export default async function RivaPage() {
  const [sponsor, advisors] = await Promise.all([apiPage<Record<string, unknown>>("/api/riva/sponsor"), apiPage<{ items: AdvisorRow[]; clubs: { id: string; name: string }[] }>("/api/riva/advisors")]);
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Bảo trợ RIVA</h1>
      <section className="space-y-4 rounded-xl border border-line bg-white p-5">
        <h2 className="font-semibold">Hồ sơ bảo trợ</h2>
        <SponsorForm siteSlug={process.env.SITE_SLUG || "clb"} initial={{ ...emptyObject(clb.singletons.sponsor.fields), ...sponsor }} />
      </section>
      <section className="space-y-4 rounded-xl border border-line bg-white p-5">
        <h2 className="font-semibold">Cố vấn chuyên môn ({advisors.items.length})</h2>
        <ul className="divide-y divide-line">
          {advisors.items.map((a) => (
            <li key={a.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-3 text-sm">
                  <span className="font-medium">{a.name}</span>
                  <span className="text-coal-500">{a.position?.vi}</span>
                  <span className={a.published ? "rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800" : "rounded-full bg-coal-100 px-2.5 py-0.5 text-xs text-coal-500"}>{a.published ? "Đang hiện" : "Chưa hiện"}</span>
                </summary>
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-4">
                    {a.photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.photo} alt="" className="size-16 rounded-full object-cover" />
                    )}
                    <UploadButton url={`/api/riva/advisors/${a.id}/photo`} accept="image/jpeg,image/png,image/webp" label="Tải ảnh" hint="JPG, PNG, WEBP — tối đa 10 MB" />
                    <MiniAction label="Xoá cố vấn" confirm={`Xoá ${a.name} khỏi danh sách cố vấn?`} run={removeAdvisor.bind(null, a.id)} />
                  </div>
                  <AdvisorForm advisor={a} clubs={advisors.clubs} />
                </div>
              </details>
            </li>
          ))}
        </ul>
        <details className="rounded-lg bg-coal-100/50 p-4">
          <summary className="cursor-pointer text-sm font-semibold">Thêm cố vấn</summary>
          <div className="mt-3">
            <AdvisorForm clubs={advisors.clubs} />
          </div>
        </details>
      </section>
    </main>
  );
}
