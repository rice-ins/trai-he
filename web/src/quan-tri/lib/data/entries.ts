import "server-only";
import { api, apiMaybe } from "@/quan-tri/lib/api";
import type { Entry } from "./types";

const base = (site: string) => `/api/sites/${encodeURIComponent(site)}/entries`;

/** Các mục của 1 collection, theo thứ tự hiển thị */
export const listEntries = (site: string, collection: string) => api<Entry[]>(base(site), { query: { collection } });

/** 1 mục (singleton dùng slug "_") */
export const getEntry = (site: string, collection: string, slug: string) =>
  apiMaybe<Entry>(`${base(site)}/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`);
