import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "저장한 숙소 한 번에 비교",
  description: "후보 숙소를 가격·이동 시간·취소 마감일로 나란히 비교",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-white text-gray-900">{children}</body>
    </html>
  );
}
