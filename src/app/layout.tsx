import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Navbar } from "@/components/layout/Navbar";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { QuickViewModal } from "@/components/product/QuickViewModal";
import { Footer } from "@/components/layout/Footer";
import { getAllCategoriesWithCounts } from "@/lib/catalog";
import { getActiveCampaigns } from "@/lib/campaigns";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BUYKART | Curated Luxury & Next-Gen Marketplace",
    template: "%s | BUYKART Marketplace",
  },
  description:
    "Discover 10,500+ curated flagship electronics, couture fashion, luxury horology, gaming rigs, and architectural living essentials on BUYKART.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [categories, campaigns] = await Promise.all([
    getAllCategoriesWithCounts(),
    getActiveCampaigns(),
  ]);
  const announcement = campaigns.find((c) => c.type === "announcement") ?? null;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('vexora_theme_v2');if(t==='dark'){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${jakarta.variable} ${inter.variable} ${jetbrains.variable} ${playfair.variable} font-sans antialiased min-h-screen flex flex-col bg-white text-neutral-900 dark:bg-[#050507] dark:text-white selection:bg-neutral-900 selection:text-white dark:selection:bg-white dark:selection:text-neutral-900`}
      >
        <StoreProvider>
          <AnnouncementBar campaign={announcement} />
          <Navbar categories={categories} />
          <main className="flex-1">{children}</main>
          <Footer categories={categories} />
          <CartDrawer />
          <QuickViewModal />
        </StoreProvider>
      </body>
    </html>
  );
}
