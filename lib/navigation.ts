export type NavIcon = "annees" | "biblio" | "envies" | "bilan";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Années", icon: "annees" },
  { href: "/bibliotheque", label: "Biblio", icon: "biblio" },
  { href: "/envies", label: "Envies", icon: "envies" },
  { href: "/bilan", label: "Bilan", icon: "bilan" },
];

/** L'onglet est actif sur sa page et ses sous-pages ; « / » seulement sur l'accueil. */
export function isNavActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
