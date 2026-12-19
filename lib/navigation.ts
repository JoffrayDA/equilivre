export type NavIcon = "biblio" | "achats" | "bilan";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Bibliothèque", icon: "biblio" },
  { href: "/envies", label: "À acheter", icon: "achats" },
  { href: "/bilan", label: "Statistiques", icon: "bilan" },
];

/** L'onglet est actif sur sa page et ses sous-pages ; « / » seulement sur l'accueil. */
export function isNavActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
