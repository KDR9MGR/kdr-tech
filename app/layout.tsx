import type { Metadata, Viewport } from "next";
import { Inter, Bowlby_One, Bodoni_Moda, Marcellus } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

// One heading face per public-site theme. They are exposed as CSS variables
// and picked up by `.site-theme[data-theme=...]` in app/globals.css, so the
// admin area never uses them.
//   doomsday: Bodoni Moda — high-contrast Didone, regal and severe (variable weight)
//   dune:     Marcellus — flared, monumental, a little ancient
//   vice:     Bowlby One — the GTA VI poster face (kept for ?theme=vice)
const displayDoomsday = Bodoni_Moda({
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display-doomsday",
  display: "swap",
});
const displayDune = Marcellus({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display-dune",
  display: "swap",
});
const displayVice = Bowlby_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display-vice",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "KDR Tech | Mobile App & Website Development Agency",
  description:
    "Full-service digital agency building custom mobile apps (Flutter, React Native) and websites (Next.js, CMS). Fixed-price packages from $400–$10,000. English-speaking team. Milestone payments. Serving USA, UK, Australia, Canada.",
  keywords: [
    "flutter app development agency",
    "react native development company",
    "mobile app development for startups",
    "next.js website development agency",
    "custom website development USA UK Australia",
    "hire flutter developer",
    "custom iOS Android app development",
    "affordable app development USA UK Australia",
    "KDR Tech mobile apps",
    "web development agency for startups",
    "CMS website development",
    "full service digital agency",
  ],
  robots: "index, follow",
  openGraph: {
    title: "KDR Tech — Mobile Apps & Websites for Founders",
    description:
      "Flutter, React Native & Next.js. Fixed prices. Weekly updates. Clients in USA, UK, AU, CA. Book a free strategy call.",
    url: "https://kdrtech.in",
    siteName: "KDR Tech",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KDR Tech — Mobile App & Website Development Agency",
    description:
      "Flutter + React Native + Next.js. Fixed prices. Milestone payments. Serving founders in USA, UK, Australia, Canada.",
    images: ["/og-image.png"],
  },
  alternates: { canonical: "https://kdrtech.in" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D0620",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "KDR Tech",
  url: "https://kdrtech.in",
  logo: "https://kdrtech.in/images/kdr-tech-logo.png",
  description:
    "Full-service digital agency specializing in mobile apps (Flutter, React Native) and websites (Next.js, CMS) for startups and founders worldwide.",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    availableLanguage: "English",
  },
  sameAs: [
    "https://www.instagram.com/app_developer_kdr",
  ],
  areaServed: ["US", "GB", "AU", "CA", "DE", "AE"],
  serviceType: ["Flutter App Development", "React Native Development", "Mobile App Development", "Next.js Website Development", "CMS Website Development", "E-commerce Development"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: components/theme/ThemeProvider mirrors the
    // active theme onto <html data-theme> after hydration.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${inter.className} ${displayDoomsday.variable} ${displayDune.variable} ${displayVice.variable} bg-theme-night overflow-y-scroll overflow-x-hidden max-w-[100vw]`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
