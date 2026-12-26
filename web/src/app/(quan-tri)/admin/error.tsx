"use client";

import { useEffect } from "react";
import { Button } from "@/quan-tri/components/ui/button";

/** Lỗi bất ngờ trong khu quản trị */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto max-w-lg p-10 text-center">
      <h1 className="text-2xl font-semibold">Trang đang gặp sự cố</h1>
      <p className="mt-2 text-coal-500">Dữ liệu bạn đã lưu không bị mất. Thử lại sau ít phút; nếu vẫn lỗi, gửi mã này cho kỹ thuật: {error.digest ?? "không có"}</p>
      <Button className="mt-6" onClick={reset}>
        Thử lại
      </Button>
    </main>
  );
}
