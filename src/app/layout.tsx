import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Disclaimer } from "@/components/Disclaimer";
import { FooterNav } from "@/components/FooterNav";
import { GlitchLogo } from "@/components/GlitchLogo";
import { MobileMenu } from "@/components/MobileMenu";
import { NavLinks } from "@/components/NavLinks";
import { PriceTicker } from "@/components/PriceTicker";
import { ScreenWatermark } from "@/components/ScreenWatermark";
import { ScrollTop } from "@/components/ScrollTop";
import { FollowOnX, X_URL, XLogo } from "@/components/XLogo";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tickcadence.com"),
  title: {
    default: "TickCadence: crypto catalyst calendar and daily market briefs",
    template: "%s · TickCadence",
  },
  description:
    "Token unlocks, US macro releases, listings and upgrades in one calendar, in your time zone. Daily crypto market briefs.",
  openGraph: { siteName: "TickCadence", type: "website" },
  // Images come from the file conventions: app/opengraph-image.jpg (+ .alt.txt; X falls back to og:image), icon/apple-icon/favicon.
  twitter: { card: "summary_large_image", site: "@TickCadence" },
};

export const viewport: Viewport = {
  themeColor: "#0b0d10",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* Minimum supported width 360 px (most common Android viewport): narrower screens scroll horizontally instead of squeezing the layout. */}
      {/* suppressHydrationWarning: browser extensions (Grammarly: data-gr-*) add attributes to <body> before hydration.
          Covers this element's own attributes only, not its children. */}
      <body
        className="flex min-h-full min-w-90 flex-col"
        suppressHydrationWarning
      >
        {/* Translucent, frosted: content scrolling under the sticky header shows through blurred. */}
        <header className="sticky top-0 z-40 border-b border-line/60 bg-black/30 backdrop-blur-md backdrop-saturate-150">
          <div className="page-col flex h-17.5 items-center justify-between">
            {/* Logo mark (design/logo.svg, viewBox cropped to the mark) + one-line tagline (smaller on phones so it fits next to the menu button at 360 px).
                Tagline and nav sit 4 px (translate-y-1) below the header centre: aligned with the centre of the "C" in the mark, not the whole mark. */}
            <Link href="/" className="flex items-center gap-2">
              <span className="sr-only">TickCadence</span>
              <GlitchLogo />
              <span className="translate-y-1 whitespace-nowrap text-xs leading-tight text-fg sm:text-[15px]">
                Crypto catalyst calendar ·{" "}
                <span className="text-accent">Daily briefs</span>
              </span>
            </Link>
            {/* Phones (< 640 px): menu button + full-screen sheet (MobileMenu). From 640 px: inline nav. */}
            <MobileMenu />
            <nav className="hidden translate-y-1 items-center text-base text-fg-2 sm:flex">
              <NavLinks />
              <a
                href={X_URL}
                target="_blank"
                rel="noopener"
                aria-label="TickCadence on X"
                className="-mr-2 flex size-11 items-center justify-center text-fg hover:text-accent"
              >
                <XLogo className="size-4.5" />
              </a>
            </nav>
          </div>
        </header>
        <PriceTicker />

        <main className="page-col flex-1 py-5">{children}</main>
        <ScrollTop />
        <ScreenWatermark />

        <footer className="border-t border-line">
          <FooterNav />
          {/* One row: disclaimer left, X button right; wraps to two lines when it does not fit (narrow phones). */}
          <div className="page-col flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-3 py-6">
            <Disclaimer />
            <a
              href="https://www.saashub.com/tickcadence?utm_source=badge&utm_campaign=badge&utm_content=tickcadence&badge_variant=color&badge_kind=approved"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full border border-line-2 bg-white px-3.5 py-1.5 text-sm font-medium text-fg hover:border-fg-2"
            >
              <span className="block h-full w-32 overflow-hidden">
                <img
                  src="https://cdn-b.saashub.com/img/badges/approved-color.png?v=1"
                  alt="TickCadence badge"
                  className="h-full w-full scale-[1.05] object-cover"
                />
              </span>
            </a>
            <a
              href="https://www.producthunt.com/products/tickcadence?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-tickcadence"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 bg-[#221d21] shrink-0 items-center gap-2 rounded-full border border-line-2 px-4 text-sm font-medium text-fg hover:border-fg-2 overflow-hidden"
            >
              <img
                alt="TickCadence - Crypto catalyst calendar &amp; daily market briefs | Product Hunt"
                width="250"
                height="54"
                src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1333832&amp;theme=dark&amp;t=1796041730118"
              ></img>
            </a>
            <FollowOnX className="shrink-0" />
          </div>
        </footer>
      </body>
    </html>
  );
}
