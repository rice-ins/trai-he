export type Site = {
  id: string;
  slug: string;
  name: string;
  blueprint: string;
  site_url: string;
  revalidate_url: string;
  revalidate_secret: string;
  /** vai trò của mình ở site này (API danh sách site trả kèm) */
  role?: "owner" | "editor";
};

export type Entry = {
  id: string;
  collection: string;
  slug: string;
  data: Record<string, unknown>;
  sort: number;
  published: boolean;
  updated_at: string;
};

export type Submission = {
  id: string;
  form_type: string;
  data: Record<string, unknown>;
  status: "moi" | "da-lien-he" | "xong";
  created_at: string;
};
