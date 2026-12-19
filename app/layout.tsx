import type { Metadata, Viewport } from "next";
import { EB_Garamond } from "next/font/google";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";
import "./globals.css";

const garamond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
  applicationName: APP_NAME,
  icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  // iPhone : ouverture en plein écran depuis l'écran d'accueil.
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f5e9d6",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" data-theme="creme" className={garamond.variable}>
      <body>{children}</body>
    </html>
  );
}
