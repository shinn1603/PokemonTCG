import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupportWidget from "@/components/SupportWidget";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap"
});

export const metadata: Metadata = {
  title: "PokéVault Store — Pokemon TCG Chính Hãng",
  description: "Cửa hàng thẻ bài Pokemon TCG chính hãng: Booster Pack, Booster Box, Elite Trainer Box, Singles và Graded Cards."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-white text-[#111111] font-sans antialiased">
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
