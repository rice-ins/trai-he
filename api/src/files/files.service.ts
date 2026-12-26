import { Readable } from "node:stream";
import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import jwt from "jsonwebtoken";
import { mongo, type Connection } from "mongoose";
import { env } from "../env";

const { GridFSBucket, ObjectId } = mongo;

/**
 * Nơi lưu file:
 * - Có cấu hình R2 (R2_*) → Cloudflare R2, khoá "<bucket>/<id>" (bucket R2 để RIÊNG TƯ, file chỉ đi qua API này)
 * - Không có → MongoDB GridFS (chạy trên máy). File cũ còn trong GridFS vẫn đọc / xoá được khi đã bật R2.
 * Hai loại:
 * - "media": ảnh / file của nội dung web — ai cũng đọc được (landing page hiển thị)
 * - "private_docs": minh chứng, tệp đính kèm của thành viên — RIÊNG TƯ, chỉ mở bằng link có hạn 5 phút do API cấp
 * id luôn là chuỗi ObjectId 24 ký tự → link /files/... và file_path trong DB không đổi dù lưu ở đâu.
 */
export type Bucket = "media" | "private_docs";

/**
 * Loại tệp được phép tải lên (NFR07). Phải khớp CẢ đuôi tệp lẫn kiểu MIME trình duyệt gửi;
 * không nhận html, svg, js, exe… Tệp nào không phải ảnh / PDF thì FilesController buộc tải về chứ không mở trên trang.
 */
const ALLOWED: Record<Bucket, Record<string, RegExp>> = {
  media: {
    jpg: /^image\/jpeg$/, jpeg: /^image\/jpeg$/, png: /^image\/png$/, webp: /^image\/webp$/, gif: /^image\/gif$/, avif: /^image\/avif$/,
    pdf: /^application\/pdf$/,
  },
  private_docs: {
    jpg: /^image\/jpeg$/, jpeg: /^image\/jpeg$/, png: /^image\/png$/, webp: /^image\/webp$/,
    pdf: /^application\/pdf$/,
    doc: /^application\/msword$/, docx: /^application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document$/,
    xls: /^application\/vnd\.ms-excel$/, xlsx: /^application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet$/,
    ppt: /^application\/vnd\.ms-powerpoint$/, pptx: /^application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation$/,
    mp4: /^video\/mp4$/,
  },
};

/** Vài byte đầu của từng loại tệp: tệp đổi đuôi (vd .exe đổi thành .pdf) bị từ chối dù đuôi và MIME khai khớp nhau */
const zip = (b: Buffer) => b.subarray(0, 2).toString("latin1") === "PK";
const ole = (b: Buffer) => b.subarray(0, 4).toString("hex") === "d0cf11e0";
const ftyp = (b: Buffer) => b.subarray(4, 8).toString("latin1") === "ftyp";
const jpg = (b: Buffer) => b.subarray(0, 3).toString("hex") === "ffd8ff";
const SIGNATURE: Record<string, (b: Buffer) => boolean> = {
  jpg, jpeg: jpg, png: (b) => b.subarray(0, 4).toString("hex") === "89504e47", gif: (b) => b.subarray(0, 4).toString("latin1") === "GIF8",
  webp: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP", avif: ftyp, mp4: ftyp,
  pdf: (b) => b.subarray(0, 1024).includes("%PDF-"), doc: ole, xls: ole, ppt: ole, docx: zip, xlsx: zip, pptx: zip,
};

/** Thông tin file trả cho FilesController (cùng dạng với GridFS) */
export type FileInfo = { filename: string; length: number; metadata?: { contentType?: string } };

const r2 = env.r2.accountId && env.r2.accessKeyId && env.r2.secretAccessKey && env.r2.bucket ? env.r2 : null;

@Injectable()
export class FilesService {
  private readonly log = new Logger("Files");
  private readonly s3 = r2
    ? new S3Client({
        region: "auto",
        endpoint: `https://${r2.accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId: r2.accessKeyId, secretAccessKey: r2.secretAccessKey },
      })
    : null;

  constructor(@InjectConnection() private readonly conn: Connection) {
    this.log.log(r2 ? `Lưu file trên Cloudflare R2 (bucket ${r2.bucket})` : "Lưu file trong MongoDB GridFS (chưa cấu hình R2)");
  }

  private key(name: Bucket, id: string) {
    return `${name}/${id}`;
  }

  private bucket(name: Bucket) {
    return new GridFSBucket(this.conn.db!, { bucketName: name });
  }

  /** Tên file an toàn cho URL */
  static safeName(name: string) {
    return name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // bỏ dấu tiếng Việt: "thử ảnh" → "thu anh"
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(-80) || "file";
  }

  /** Tệp không thuộc danh sách cho phép → 400 */
  static assertAllowed(file: Express.Multer.File, name: Bucket) {
    const ext = file.originalname.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
    const rule = ALLOWED[name][ext];
    if (!rule || !rule.test(file.mimetype)) throw new BadRequestException(`Loại tệp không được hỗ trợ. Chỉ nhận: ${Object.keys(ALLOWED[name]).join(", ")}`);
    if (!SIGNATURE[ext]?.(file.buffer)) throw new BadRequestException("Nội dung tệp không đúng với đuôi tệp. Hãy xuất hoặc lưu lại tệp rồi tải lên.");
  }

  async upload(name: Bucket, file: Express.Multer.File, metadata: Record<string, unknown>) {
    if (this.s3 && r2) {
      const id = new ObjectId().toHexString();
      await this.s3.send(
        new PutObjectCommand({
          Bucket: r2.bucket,
          Key: this.key(name, id),
          Body: file.buffer,
          ContentType: file.mimetype,
          ContentLength: file.size,
          // metadata S3 chỉ nhận ASCII → mã hoá tên file tiếng Việt và giá trị
          Metadata: Object.fromEntries(
            Object.entries({ ...metadata, filename: file.originalname }).map(([k, v]) => [k.replace(/[^a-z0-9-]/gi, "-"), encodeURIComponent(String(v ?? ""))]),
          ),
        }),
      );
      return id;
    }
    const stream = this.bucket(name).openUploadStream(file.originalname, { metadata: { ...metadata, contentType: file.mimetype } });
    await new Promise<void>((resolve, reject) => {
      stream.once("finish", () => resolve());
      stream.once("error", reject);
      stream.end(file.buffer);
    });
    return String(stream.id);
  }

  async open(name: Bucket, id: string): Promise<{ info: FileInfo; stream: Readable }> {
    if (!ObjectId.isValid(id)) throw new NotFoundException("Không có file");
    if (this.s3 && r2) {
      try {
        const obj = await this.s3.send(new GetObjectCommand({ Bucket: r2.bucket, Key: this.key(name, id) }));
        const filename = obj.Metadata?.filename ? decodeURIComponent(obj.Metadata.filename) : id;
        return {
          info: { filename, length: Number(obj.ContentLength ?? 0), metadata: { contentType: obj.ContentType } },
          stream: obj.Body as Readable,
        };
      } catch (e) {
        if ((e as { name?: string }).name !== "NoSuchKey") throw e;
        // không có trên R2 → có thể là file cũ còn trong GridFS
      }
    }
    const _id = new ObjectId(id);
    const info = await this.bucket(name).find({ _id }).next();
    if (!info) throw new NotFoundException("Không có file");
    return { info, stream: this.bucket(name).openDownloadStream(_id) };
  }

  async remove(name: Bucket, id: string) {
    if (!id || !ObjectId.isValid(id)) return;
    if (this.s3 && r2) await this.s3.send(new DeleteObjectCommand({ Bucket: r2.bucket, Key: this.key(name, id) })); // không có → R2 vẫn trả OK
    await this.bucket(name)
      .delete(new ObjectId(id))
      .catch(() => undefined); // file đã mất / không nằm trong GridFS → bỏ qua
  }

  /** Link xem tệp riêng tư có hạn 5 phút — chỉ cấp sau khi đã kiểm tra quyền người gọi */
  signDocLink(fileId: string) {
    return `/files/docs/${jwt.sign({ f: fileId, k: "doc" }, env.jwtSecret, { expiresIn: 300 })}`;
  }

  verifyDocLink(token: string) {
    try {
      const p = jwt.verify(token, env.jwtSecret) as { f?: string; k?: string };
      if (p.k === "doc" && p.f) return p.f;
    } catch {}
    throw new NotFoundException("Link đã hết hạn — mở lại từ trang hồ sơ");
  }
}
