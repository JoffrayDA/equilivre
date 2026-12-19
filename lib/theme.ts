export type Theme = "creme" | "moderne";

export const THEMES: ReadonlyArray<{ value: Theme; label: string }> = [
  { value: "creme", label: "Papier crème" },
  { value: "moderne", label: "Moderne" },
];

export const THEME_STORAGE_KEY = "equilivre-theme";

/** Couvertures : vraies images quand il y en a, ou gravures partout (étagère homogène). */
export type CoverMode = "images" | "gravures";

export const COVER_MODES: ReadonlyArray<{ value: CoverMode; label: string }> = [
  { value: "images", label: "Vraies couvertures" },
  { value: "gravures", label: "Gravures partout" },
];

export const COVERS_STORAGE_KEY = "equilivre-couvertures";

export function applyCoverMode(mode: CoverMode) {
  document.documentElement.dataset.covers = mode;
}

/** Couleur de la barre du navigateur pour chaque thème (= fond de page). */
export const THEME_COLORS: Record<Theme, string> = { creme: "#f5e9d6", moderne: "#0e0e10" };

/** Applique un thème à la page (et à la barre du téléphone). */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", THEME_COLORS[theme]);
    meta.removeAttribute("media");
  });
}

/**
 * Script lancé avant l'affichage : choix mémorisé, sinon réglage du téléphone.
 * Évite d'afficher un instant le mauvais thème.
 */
export const THEME_SCRIPT = `(function(){try{
var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
if(t!=="creme"&&t!=="moderne"){t=matchMedia("(prefers-color-scheme: dark)").matches?"moderne":"creme";}
document.documentElement.dataset.theme=t;
document.documentElement.dataset.covers=localStorage.getItem(${JSON.stringify(COVERS_STORAGE_KEY)})==="gravures"?"gravures":"images";
var c=${JSON.stringify(THEME_COLORS)}[t];
document.addEventListener("DOMContentLoaded",function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c);m.removeAttribute("media");});});
}catch(e){}})();`;
