import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Équilivre",
  description: "Mes lectures, année après année",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
