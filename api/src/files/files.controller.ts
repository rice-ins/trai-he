import { Controller, Get, Param, Res } from "@nestjs/common";
import type { Response } from "express";
import { FilesService, type Bucket } from "./files.service";

/** Đọc file. Next.js chuyển tiếp /files/* sang đây (rewrite), nên link ảnh nằm cùng địa chỉ trang quản trị. */
@Controller("files")
export class FilesController {
  constructor(private readonly files: FilesService) {}

  private async send(res: Response, bucket: Bucket, id: string, cache: string, download = false) {
    const { info, stream } = await this.files.open(bucket, id);
    const type = String(info.metadata?.contentType ?? "application/octet-stream");
    res.setHeader("content-type", type);
    res.setHeader("content-length", String(info.length));
    res.setHeader("cache-control", cache);
    res.setHeader("x-content-type-options", "nosniff");
    // chỉ hiển thị thẳng ảnh / PDF; loại khác (html, svg…) buộc tải về để không chạy được mã trên trang này
    const inline = !download && /^(image\/(png|jpe?g|gif|webp|avif)|application\/pdf)$/.test(type);
    res.setHeader("content-disposition", `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(info.filename)}`);
    stream.on("error", () => res.destroy()).pipe(res);
  }

  /** Ảnh / file nội dung web — công khai, cache lâu (mỗi lần tải lên là 1 id mới) */
  @Get("media/:id/:name")
  media(@Param("id") id: string, @Res() res: Response) {
    return this.send(res, "media", id, "public, max-age=31536000, immutable");
  }

  /** Tệp riêng tư (minh chứng…) — chỉ mở được bằng link có hạn do API cấp sau khi kiểm tra quyền */
  @Get("docs/:token")
  doc(@Param("token") token: string, @Res() res: Response) {
    return this.send(res, "private_docs", this.files.verifyDocLink(token), "private, no-store");
  }
}
