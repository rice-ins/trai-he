import { Be_Vietnam_Pro, Lora } from "next/font/google";

/** Font chữ thân bài — hỗ trợ tiếng Việt đầy đủ */
export const bodyFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bvp",
  display: "swap",
});

/** Font tiêu đề — serif, có đủ dấu tiếng Việt */
export const displayFont = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display-face",
  display: "swap",
});
