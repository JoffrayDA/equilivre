import type { Metadata, Viewport } from "next";
import { EB_Garamond, Manrope } from "next/font/google";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";
import { THEME_COLORS, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const garamond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
  display: "swap",
});

// Thème Moderne seulement : pas de préchargement pour le thème clair.
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
  applicationName: APP_NAME,
  // Noms versionnés (v2) : le téléphone ne garde pas une ancienne icône en cache.
  icons: {
    icon: [
      { url: "/icons/equilivre-v2-favicon.ico", sizes: "any" },
      { url: "/icons/equilivre-v2-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/equilivre-v2-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/equilivre-v2-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
  // iPhone : ouverture en plein écran depuis l'écran d'accueil.
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.creme },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.moderne },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Thème et couvertures sont posés par le script avant l'affichage : les attributs peuvent différer du rendu serveur.
    <html
      lang="fr"
      data-theme="creme"
      data-covers="images"
      className={`${garamond.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
