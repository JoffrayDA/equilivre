import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/layout/PageTitle";
import { Shelf } from "@/components/covers/Shelf";
import type { CoverBook } from "@/components/covers/BookCover";
import { COVER_MOTIFS, MOTIFS } from "@/lib/covers/motifs";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Démo couvertures" };

type DemoBook = CoverBook & { id: string };

/** Fausse couverture SVG aux dimensions voulues, pour tester les formats d'image. */
function fakeImage(width: number, height: number, color: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#1d1410"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<rect x="6%" y="6%" width="88%" height="88%" fill="none" stroke="#f4e6c8" stroke-width="2" opacity=".6"/>
<text x="50%" y="50%" fill="#f4e6c8" font-family="Georgia, serif" font-size="${Math.min(width, height) / 6}" text-anchor="middle" dominant-baseline="middle">${label}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const IMAGES: DemoBook[] = [
  { id: "i1", title: "Standard", coverUrl: fakeImage(200, 300, "#6d2a3a", "2:3") },
  { id: "i2", title: "Très étroit", coverUrl: fakeImage(100, 300, "#2f5a4c", "1:3"), favorite: true },
  { id: "i3", title: "Carré", coverUrl: fakeImage(300, 300, "#2c4a78", "1:1") },
  { id: "i4", title: "Paysage", coverUrl: fakeImage(400, 260, "#8a5a1c", "paysage") },
  { id: "i5", title: "Poche", coverUrl: fakeImage(110, 180, "#4a3a6a", "poche") },
  { id: "i6", title: "Grand format", coverUrl: fakeImage(600, 800, "#7a2b22", "3:4") },
];

const DESSINEES: DemoBook[] = [
  { id: "d1", title: "Ô", author: "Mila Varenne" },
  { id: "d2", title: "Brume", author: "Jean-Baptiste Orlac", favorite: true },
  { id: "d3", title: "Les Heures lentes", author: "Anaïs de La Roche-Vernier" },
  { id: "d4", title: "Le Très Long Voyage de la dernière bibliothécaire des îles du Nord", author: "Théodore Bellanger-Moulin" },
  { id: "d5", title: "Anticonstitutionnellement", author: "Homère" },
  { id: "d6", title: "Sel", author: null },
  { id: "d7", title: "Chroniques d’un été sans fin au bord du lac gelé, tome II : le retour", author: "Clara Ménard, Paul Ménard", favorite: true },
  { id: "d8", title: "Nuit", author: "Ève Sandor" },
  { id: "d9", title: "Ce que la marée laisse", author: "Yann Le Goff" },
  { id: "d10", title: "Siddhartha", author: "Hugo Vasseur", favorite: true },
  { id: "d11", title: "Bibliothèque", author: "Rose Aubert" },
  { id: "d12", title: "Extraordinairement incompréhensible", author: "Max Ledoux", favorite: true },
];

const MELANGE: DemoBook[] = [
  { id: "m1", title: "Les Jardins suspendus", author: "Irène Folch", coverUrl: fakeImage(200, 310, "#1f4a4f", "image") },
  { id: "m2", title: "L’Atlas des choses perdues", author: "Basile Arnaud", favorite: true },
  { id: "m3", title: "Image introuvable (repli)", author: "Lucie Tessier", coverUrl: "/couverture-introuvable.jpg" },
  { id: "m4", title: "Pixel vide (repli)", author: "Noé Garnier", coverUrl: fakeImage(1, 1, "#000000", "") , favorite: true },
  { id: "m5", title: "Un", author: "Sacha Dumas", coverUrl: fakeImage(90, 300, "#50502e", "étroit") },
];

/** Toutes les gravures du catalogue, chacune forcée sur une couverture à son nom. */
const GRAVURES: DemoBook[] = COVER_MOTIFS.map((m) => ({ id: `g-${m}`, title: MOTIFS[m].label, author: m, motif: m }));

const SECTIONS = [
  { title: "Images de formats variés", books: IMAGES },
  { title: "Couvertures dessinées, titres courts et longs", books: DESSINEES },
  { title: "Mélange, coups de cœur et images en échec", books: MELANGE },
  { title: `Les ${COVER_MOTIFS.length} gravures`, books: GRAVURES },
];

export default function DemoCouverturesPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <>
      <PageTitle>Démo couvertures</PageTitle>
      {SECTIONS.map((section) => (
        <section key={section.title} className={styles.section}>
          <h2 className={styles.heading}>{section.title}</h2>
          <Shelf books={section.books} />
        </section>
      ))}
    </>
  );
}
