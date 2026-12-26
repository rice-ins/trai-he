import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./quan-tri.css";

const font = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-bvp" });

export const metadata: Metadata = {
  title: { default: "Quản trị CLB", template: "%s | Quản trị CLB" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${font.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
