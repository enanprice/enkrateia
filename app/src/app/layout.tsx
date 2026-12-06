import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Alegreya, Alegreya_Sans, EB_Garamond } from "next/font/google";
import { Mark } from "@/components/Mark";
import "./globals.css";

const display = Alegreya({ subsets: ["latin"], weight: "500", variable: "--font-display" });
const sans = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-sans" });
const greek = EB_Garamond({ subsets: ["greek-ext"], weight: "400", variable: "--font-greek" });

export const metadata: Metadata = {
  title: "enkrateia",
  description: "Answer twice. See what changes.",
};

export const viewport: Viewport = { themeColor: "#f5f2ec" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${greek.variable}`}>
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link className="brand" href="/" aria-label="enkrateia home">
              <Mark />
              <span>enkrateia</span>
            </Link>
            <nav className="site-nav" aria-label="Main">
              <Link href="/fast">Fast</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <span>enkrateia</span>
            <span>Anonymous. Answers encrypted.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
