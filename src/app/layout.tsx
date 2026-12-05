import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/frontend/site-footer";
import "./globals.css";

// The weights the design uses.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: { default: "PeerMatch", template: "%s · PeerMatch" },
  description:
    "PeerMatch finds researchers who have published on your manuscript's topic and gives you a ranked shortlist of reviewers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: Next.js still changes pages without the smooth scroll.
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
