"use client";

import { useActionState, useState, useTransition } from "react";
import { saveSettings, testRevalidate } from "@/app/(quan-tri)/admin/[site]/cai-dat/actions";
import type { Site } from "@/quan-tri/lib/data/types";
import { Button } from "@/quan-tri/components/ui/button";

/** Cài đặt site: địa chỉ trang web, link cập nhật */
export function SettingsForm({ site }: { site: Site }) {
  const [state, action, pending] = useActionState(saveSettings.bind(null, site.slug), null);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, start] = useTransition();
  const row = (name: keyof Site, label: string, hint: string) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <span className="block text-xs text-coal-500">{hint}</span>
      <input name={name} defaultValue={String(site[name] ?? "")} className="field" />
    </label>
  );
  return (
    <form action={action} className="max-w-2xl space-y-5">
      {row("name", "Tên site", "Hiện trong trang quản trị")}
      {row("site_url", "Địa chỉ trang web", "Ví dụ https://ten-mien.vn — nhiều địa chỉ thì cách nhau dấu phẩy. Dùng cho xem trước ảnh và chỉ cho các địa chỉ này đọc API / gửi form")}
      {row("revalidate_url", "Link cập nhật", "Ví dụ https://ten-mien.vn/api/revalidate — API gọi sau mỗi lần Lưu để trang web hiện nội dung mới")}
      <div className="rounded-xl bg-coal-100/60 p-4 text-sm">
        <p className="font-medium">Khoá bí mật cập nhật</p>
        <p className="text-xs text-coal-500">Dán vào biến REVALIDATE_SECRET của web (web/.env.local, hoặc trên Vercel)</p>
        <code className="mt-2 block break-all rounded bg-white px-2 py-1.5 text-xs">{site.revalidate_secret}</code>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={pending}>Lưu cài đặt</Button>
        <Button type="button" variant="outline" disabled={testing} onClick={() => start(async () => setTest(await testRevalidate(site.slug)))}>
          Thử cập nhật trang web
        </Button>
      </div>
      {state && <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.text}</p>}
      {test && <p className={`text-sm ${test.ok ? "text-green-700" : "text-red-600"}`}>{test.text}</p>}
    </form>
  );
}
