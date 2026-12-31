import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Instrument_Sans, Pixelify_Sans } from "next/font/google";
import { Nav } from "@/components/nav";
import { Toaster } from "@/components/ui";
import "./globals.css";

const sans = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });
const display = Chakra_Petch({ variable: "--font-chakra", weight: "700", subsets: ["latin"] });
const pixel = Pixelify_Sans({ variable: "--font-pixelify", weight: "600", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: "DEXVERSE: the real-world field guide", template: "%s | DEXVERSE" },
  description: "Discover the extraordinary hidden in everyday things.",
  icons: "/icon.svg",
  openGraph: { siteName: "DEXVERSE", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#d92f35" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${pixel.variable}`}>
      <body className="flex min-h-svh flex-col pb-24 lg:pb-0">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-paper">Skip to content</a>
        <Nav />
        <div className="page flex-1">
          <main id="main" className="main w-full">{children}</main>
        </div>
        <footer className="mx-auto w-full max-w-7xl px-5 pb-8 text-[0.9rem] text-soft lg:px-8">
          <p className="border-t border-rule pt-6">Your finds and progress stay in this browser. Guidance is a starting point, so check local rules and labels before you act.</p>
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
