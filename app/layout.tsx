import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Tây Nguyên Lô Cồ · Bản đồ cà phê Buôn Ma Thuột",
  description:
    "Khám phá những góc cà phê ở Buôn Ma Thuột, chia sẻ trải nghiệm và lên lịch trình theo gu của bạn.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
