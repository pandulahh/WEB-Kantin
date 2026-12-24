import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SMART-K — Pesan dari Kelas, Ambil Tanpa Antre",
  description:
    "Website pemesanan makanan, makanan ringan, dan peralatan sekolah SMART-K dengan pembayaran QRIS dinamis tanpa buat akun.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={hanken.variable}>
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
