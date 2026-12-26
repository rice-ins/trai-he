/** Số trang PDF tối đa ghép vào 1 ảnh */
export const MAX_PDF_PAGES = 5;
const WIDTH = 1400;

export const isPdf = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

/**
 * Chuyển PDF thành 1 ảnh JPG (các trang nối dọc) ngay trên trình duyệt, trước khi tải lên.
 * Dùng ảnh thay vì nhúng PDF vì nhiều điện thoại không hiện PDF trong trang, và chữ đã che trong PDF không còn copy ra được.
 * pdfjs chỉ tải về khi thật sự chọn file PDF.
 */
export async function pdfToImage(file: File): Promise<{ image: File; pages: number }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const pdf = await task.promise;
    const pages = await Promise.all(Array.from({ length: Math.min(pdf.numPages, MAX_PDF_PAGES) }, (_, i) => pdf.getPage(i + 1)));
    const viewports = pages.map((p) => p.getViewport({ scale: WIDTH / p.getViewport({ scale: 1 }).width }));

    const out = document.createElement("canvas");
    out.width = WIDTH;
    out.height = viewports.reduce((sum, v) => sum + Math.ceil(v.height), 0);
    const ctx = out.getContext("2d")!;
    let y = 0;
    for (const [i, page] of pages.entries()) {
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH;
      canvas.height = Math.ceil(viewports[i].height);
      await page.render({ canvasContext: canvas.getContext("2d")!, viewport: viewports[i], background: "#fff" }).promise;
      ctx.drawImage(canvas, 0, y);
      y += canvas.height;
    }

    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/jpeg", 0.88));
    if (!blob) throw new Error("Không tạo được ảnh từ PDF");
    return { image: new File([blob], file.name.replace(/\.pdf$/i, "") + ".jpg", { type: "image/jpeg" }), pages: pdf.numPages };
  } finally {
    await task.destroy();
  }
}
