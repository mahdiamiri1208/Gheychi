import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { appConfig } from "@/config/app";
import { messages } from "@/messages/fa";
import { DevToolsPanel } from "@/components/shared/DevToolsPanel";
import { Providers } from "./providers";
import "./globals.css";

const vazirmatn = localFont({
  src: [
    {
      path: "../fonts/vazirmatn-arabic-wght-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../fonts/vazirmatn-latin-wght-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../fonts/vazirmatn-latin-ext-wght-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.siteUrl),
  title: {
    default: messages.routes.home.title,
    template: `%s | ${messages.common.appName}`,
  },
  description: messages.routes.home.description,
  applicationName: appConfig.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: appConfig.name,
    title: messages.routes.home.title,
    description: messages.routes.home.description,
    images: ["/brand/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: messages.common.appName,
    description: messages.common.tagline,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F0D3A",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={vazirmatn.variable}
    >
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
        {appConfig.devTools ? <DevToolsPanel /> : null}
        <Toaster dir="rtl" position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
