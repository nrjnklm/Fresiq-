import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import { CartDrawer } from "@/components/cart-drawer";
import { ShoppingAssistant } from "@/components/chat";
import { Header } from "@/components/header";
import { LocationPicker } from "@/components/location-picker";
import { Providers } from "@/components/providers";
import { aiEnabled } from "@/lib/ai/model";
import { getLocation } from "@/lib/catalog";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import { currentUser, isAdmin } from "@/lib/supabase/server";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: "Premium grocery delivery with an AI shopping assistant. Fresh essentials, editorial curation, intelligent quick-commerce.",
  icons: [{ url: "/logo-icon.svg", sizes: "64x64", type: "image/svg+xml" }],
  openGraph: {
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description: "Premium grocery delivery with an AI shopping assistant.",
    type: "website",
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1b5e20" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [location, user, admin] = await Promise.all([
    getLocation(),
    currentUser().catch(() => null),
    isAdmin().catch(() => false),
  ]);
  return (
    <html lang="en" className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head />
      <Script id="theme-init" strategy="beforeInteractive">
        {`
          (() => {
            try {
              const saved = localStorage.getItem('fresiq-theme');
              if (saved === 'dark') {
                document.documentElement.classList.add('dark');
              }
            } catch {}
          })();
        `}
      </Script>
      <body className="min-h-screen font-sans transition-colors duration-300">
        <Providers initialLocation={location} aiEnabled={aiEnabled()} userEmail={user?.email ?? null}>
          <Header isAdmin={admin} />
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
          <footer className="mx-auto max-w-7xl px-4 pb-24 pt-16">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-t border-border pt-8">
              <p className="text-xs text-text-muted">
                {APP_NAME} is a personal learning project. Prices, stores and deliveries are simulated.
              </p>
            </div>
          </footer>
          <CartDrawer />
          <LocationPicker />
          <ShoppingAssistant />
        </Providers>
      </body>
    </html>
  );
}
