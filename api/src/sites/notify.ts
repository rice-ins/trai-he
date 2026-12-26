/** Gọi ra ngoài: báo landing page làm mới dữ liệu */

type SiteLike = { revalidate_url: string; revalidate_secret: string };

async function callOnce(site: SiteLike) {
  const res = await fetch(site.revalidate_url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": site.revalidate_secret },
    body: JSON.stringify({ tag: "content" }),
    signal: AbortSignal.timeout(20000),
  });
  return { ok: res.ok, reason: res.ok ? "" : `Landing page trả về ${res.status}` };
}

/**
 * Báo landing page làm mới dữ liệu (gọi sau mỗi lần Lưu). Lỗi mạng không chặn việc lưu.
 * Mạng chập chờn / Vercel đang khởi động → chờ tới 20 giây và thử lại 1 lần trước khi báo lỗi.
 */
export async function revalidateSite(site: SiteLike) {
  // không khai báo link cập nhật = landing đọc thẳng API mỗi lần mở trang → luôn có bản mới
  if (!site.revalidate_url) return { ok: true, reason: "" };
  let last = { ok: false, reason: "Không gọi được landing page" };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      last = await callOnce(site);
      // 401/404… thử lại cũng vậy → trả luôn
      if (last.ok || !/ 5\d\d$/.test(last.reason)) return last;
    } catch (e) {
      last = { ok: false, reason: e instanceof Error ? e.message : "Không gọi được landing page" };
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 1500));
  }
  return last;
}
