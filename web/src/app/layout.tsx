import type { Metadata } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { Anek_Latin } from "next/font/google";
import "@/styles/base.css";
import "@/styles/home.css";
import "@/styles/report.css";
import "@/styles/app.css";

// Self-hosted by next/font: the CSP is `font-src 'self'`, so a <link> to Google Fonts would be blocked.
const anek = Anek_Latin({ variable: "--font-anek", subsets: ["latin"], axes: ["wdth"], display: "swap" });

const TITLE = "ProofMart · Does this bank statement add up?";
const DESCRIPTION =
  "Drop in a PDF bank statement. ProofMart adds up every row again and shows you where the numbers stop agreeing, with the sum behind each one.";

export const metadata: Metadata = {
  metadataBase: new URL("https://proofmart.shop"),
  alternates: {
    canonical: "./",
  },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://proofmart.shop",
    siteName: "ProofMart",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  verification: {
    google: "sozhQivIDqNiX66dL6Rx0gFIHqeyKvYW3PWgMx6-X-o",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={anek.variable}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "ProofMart",
              url: "https://proofmart.shop",
              description: DESCRIPTION,
            }),
          }}
        />
        <a href="#main" className="skip">
          Skip to content
        </a>
        {children}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-LW870PL3HS" strategy="afterInteractive" />
        <Script src="/ga-init.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
