import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupportWidget from "@/components/SupportWidget";

export const metadata: Metadata = {
  title: "PokéVault TCG — Sàn Thẻ Bài Pokémon Chính Hãng",
  description: "Chuyên thẻ bài Pokémon TCG chính hãng: Singles EN/JP, Sealed Box/ETB, Graded Slabs PSA/BGS/CGC & phụ kiện bảo quản chuẩn collector."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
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
