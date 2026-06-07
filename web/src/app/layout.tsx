import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import { ViewTransitionRouter } from "@/lib/motion/ViewTransitionRouter";
import { localeSchema } from "@/lib/report/schema";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pulse — Take the pulse of your onchain wealth",
  description:
    "An AI health check, pre-trade firewall, and on-chain proof for Mantle wallets. Scan your wallet, understand your risk, verify it on-chain.",
  metadataBase: new URL("https://pulse.wuxie233.com"),
  openGraph: {
    title: "Pulse — Take the pulse of your onchain wealth",
    description:
      "An AI health check and pre-trade firewall for Mantle wallets.",
    url: "https://pulse.wuxie233.com",
    siteName: "Pulse",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale = localeSchema
    .catch("en")
    .parse(cookieStore.get("pulse_lang")?.value);

  return (
    <html
      lang={locale}
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full">
        <ViewTransitionRouter />
        {children}
      </body>
    </html>
  );
}
