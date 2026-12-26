import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Gộp className Tailwind, loại bỏ class trùng/xung đột */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
