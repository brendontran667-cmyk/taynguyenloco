import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Lô Cồ · Bản đồ cà phê Việt Nam",
  description:
    "Khám phá những góc cà phê ở Đà Nẵng, Buôn Ma Thuột và Vũng Tàu, chia sẻ trải nghiệm và lên lịch trình theo gu của bạn.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <base href="/" />
      </head>
      <body>{children}</body>
    </html>
  );
}
