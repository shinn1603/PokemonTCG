import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupportWidget from "@/components/SupportWidget";

export const metadata: Metadata = {
  title: "PokéVault — Shop Thẻ Bài Pokémon Chính Hãng",
  description: "Cửa hàng thẻ bài Pokémon chính hãng Anh / Nhật: thẻ lẻ, hộp nguyên seal, thẻ chấm điểm PSA/CGC và phụ kiện bảo quản."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col bg-[#F7F5F0] text-stone-900 antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <SupportWidget />
        </AppProvider>
      </body>
    </html>
  );
}
