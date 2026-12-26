import { en } from "./en";
import { vi, type Dictionary } from "./vi";
import type { Locale } from "./config";

const dictionaries: Record<Locale, Dictionary> = { vi, en };
/** Chữ giao diện theo ngôn ngữ */
export const getDictionary = (locale: Locale) => dictionaries[locale];
export type { Dictionary };
