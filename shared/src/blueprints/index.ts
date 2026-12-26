import type { Blueprint } from "./types";
import { clb } from "./clb";

/** Đăng ký blueprint — landing page mới: tạo file blueprint rồi thêm vào đây */
const blueprints: Record<string, Blueprint> = { clb };

export function getBlueprint(name: string): Blueprint {
  const b = blueprints[name];
  if (!b) throw new Error(`Chưa có blueprint "${name}" trong shared/src/blueprints/index.ts`);
  return b;
}

/** Mục menu (singleton hoặc collection) theo key */
export function findSection(b: Blueprint, key: string) {
  if (b.singletons[key]) return { type: "singleton" as const, key, def: b.singletons[key] };
  if (b.collections[key]) return { type: "collection" as const, key, def: b.collections[key] };
  return null;
}

export type { Blueprint, CollectionDef, Field, Fields, Option, SingletonDef } from "./types";
