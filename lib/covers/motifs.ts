/**
 * Gravures des couvertures dessinées : dessins SVG (viewBox 0 0 100 60), façon linogravure.
 * Trois couleurs seulement, fournies par la palette de la couverture :
 *   M  = encre claire principale, M2 = encre secondaire, BG = fond (sert à « graver » des détails).
 * Chaque gravure a des genres (familles) et des mots du titre qui la font choisir.
 */

const M = "var(--motif)";
const M2 = "var(--motif-2)";
const BG = "var(--bg)";

// ---------------------------------------------------------------------------
// Petits outils de dessin
// ---------------------------------------------------------------------------

/** Rayons répartis entre deux angles (0 = vers le haut), autour de l'origine. */
function rays(count: number, inner: number, outer: number, from: number, to: number): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = from + ((to - from) * (i + 0.5)) / count;
    return `<line x1="0" y1="${-inner}" x2="0" y2="${-outer}" transform="rotate(${angle})"/>`;
  }).join("");
}

/** Hirondelle centrée sur l'origine. */
const swallow = (x: number, y: number, k: number) =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M-12 -3 C-7 -4 -3 -2 0 2 C3 -2 7 -4 12 -3 C7 -1 3 2 1 6 L0 9 L-1 6 C-3 2 -7 -1 -12 -3 Z"/>`;

/** Étoile à quatre branches. */
const sparkle = (x: number, y: number, r: number, fill: string) => {
  const k = r / 4;
  return `<path transform="translate(${x} ${y})" fill="${fill}" d="M0 ${-r} L${k} ${-k} L${r} 0 L${k} ${k} L0 ${r} L${-k} ${k} L${-r} 0 L${-k} ${-k} Z"/>`;
};

/** Feuille en amande, pointe vers le haut, base à l'origine. */
const leaf = (x: number, y: number, len: number, angle: number, fill: string) =>
  `<path transform="translate(${x} ${y}) rotate(${angle})" fill="${fill}" d="M0 0 C${-len * 0.32} ${-len * 0.35} ${-len * 0.25} ${-len * 0.8} 0 ${-len} C${len * 0.25} ${-len * 0.8} ${len * 0.32} ${-len * 0.35} 0 0 Z"/>`;

const dots = (points: ReadonlyArray<readonly [number, number, number]>, fill: string) =>
  `<g fill="${fill}">${points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;

/** Écailles de vagues (seigaiha) dans un médaillon rond. */
function seigaiha(): string {
  let scales = "";
  [8, 16, 24, 32, 40, 48, 56, 64].forEach((cy, row) => {
    for (let i = 0; i < 7; i++) {
      const cx = -10 + (row % 2 === 0 ? 10 : 0) + i * 20;
      scales += `<g transform="translate(${cx} ${cy})"><circle r="10" fill="${BG}"/><circle r="8.4" fill="none" stroke="${M}" stroke-width="1.7"/><circle r="5" fill="none" stroke="${M2}" stroke-width="1.7"/><circle r="1.8" fill="${M}"/></g>`;
    }
  });
  return `<defs><clipPath id="cover-motif-vagues"><circle cx="50" cy="30" r="27"/></clipPath></defs><circle cx="50" cy="30" r="29" fill="none" stroke="${M}" stroke-width="1.6"/><g clip-path="url(#cover-motif-vagues)">${scales}</g>`;
}

/** Fougère : tige courbe et feuilles alternées. */
function fern(): string {
  const leaves = [
    [50.2, 50, -1],
    [50.4, 44, 1],
    [51, 37, -1],
    [51.8, 30, 1],
    [53, 23, -1],
    [55, 16, 1],
    [57.5, 9, -1],
  ];
  return `<g transform="translate(50 30) scale(1.25 1.05) translate(-52 -30)"><path d="M50 58 C50 40 52 22 60 4" stroke="${M}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${leaves
    .map(([x, y, side], i) => leaf(x, y, 18 - i * 1.8, side * 55, i % 2 ? M2 : M))
    .join("")}</g>`;
}

/** Couronne de lauriers : deux branches qui montent en arc de part et d'autre. */
function laurels(): string {
  const r = (n: number) => Math.round(n * 10) / 10;
  let left = "";
  for (let i = 0; i < 7; i++) {
    const theta = ((105 + i * 22) * Math.PI) / 180;
    const x = 50 + 23 * Math.cos(theta);
    const y = 31 + 25 * Math.sin(theta);
    // Sens de la pousse le long de l'arc, puis une feuille vers l'extérieur et une vers l'intérieur.
    const dir = (Math.atan2(Math.cos(theta), -Math.sin(theta)) * 180) / Math.PI + 90;
    left += leaf(r(x), r(y), 10, r(dir - 35), i % 2 ? M2 : M) + leaf(r(x), r(y), 8, r(dir + 30), i % 2 ? M : M2);
  }
  return `<path d="M47 56 C30 54 24 40 26 28 C27 20 32 12 40 7 M53 56 C70 54 76 40 74 28 C73 20 68 12 60 7" stroke="${M}" stroke-width="1.6" fill="none"/><g>${left}</g><g transform="translate(100 0) scale(-1 1)">${left}</g><path d="M44 57 L50 53 L56 57" stroke="${M2}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
}

/** Empreinte digitale : ellipses concentriques interrompues. */
function fingerprint(): string {
  let s = "";
  for (let i = 0; i < 6; i++) {
    const rx = 4 + i * 4;
    const ry = rx * 1.25;
    const len = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2);
    s += `<ellipse cx="50" cy="31" rx="${rx}" ry="${ry > 27 ? 27 : ry}" stroke-dasharray="${Math.round(len * 0.7)} ${Math.round(len * 0.08)} ${Math.round(len * 0.12)} 400" transform="rotate(${i * 37} 50 31)"/>`;
  }
  return `<g fill="none" stroke="${M}" stroke-width="2.2" stroke-linecap="round">${s}</g>`;
}

/** Rose des vents. */
function compass(): string {
  const point = (angle: number, len: number, w: number, fill: string, fill2: string) =>
    `<g transform="rotate(${angle})"><path d="M0 0 L${-w} ${-w} L0 ${-len} Z" fill="${fill}"/><path d="M0 0 L${w} ${-w} L0 ${-len} Z" fill="${fill2}"/></g>`;
  return `<circle cx="50" cy="30" r="24" fill="none" stroke="${M2}" stroke-width="1.6"/><circle cx="50" cy="30" r="20" fill="none" stroke="${M2}" stroke-width="0.8"/><g transform="translate(50 30)">${[45, 135, 225, 315]
    .map((a) => point(a, 17, 3.5, M2, M2))
    .join("")}${[0, 90, 180, 270].map((a) => point(a, 27, 5, M, BG)).join("")}<circle r="2.4" fill="${M}"/></g>`;
}

/** Galaxie spirale : deux bras et des étoiles. */
function galaxy(): string {
  const arm = (rot: number) =>
    `<path transform="rotate(${rot} 50 30)" d="M50 30 C58 26 66 30 64 38 C61 48 44 50 36 42 C28 34 32 20 44 14 C54 9 70 12 78 22" fill="none" stroke="${M}" stroke-width="3.2" stroke-linecap="round"/>`;
  return `<circle cx="50" cy="30" r="6" fill="${M}"/>${arm(0)}${arm(180)}${dots(
    [
      [20, 12, 1.2],
      [84, 48, 1.4],
      [16, 46, 1],
      [86, 14, 1],
      [72, 54, 1],
      [28, 56, 1.1],
    ],
    M2,
  )}`;
}

/** Constellation : étoiles reliées. */
function constellation(): string {
  const stars: Array<[number, number]> = [
    [14, 40],
    [28, 30],
    [42, 34],
    [54, 20],
    [70, 16],
    [84, 26],
    [76, 44],
  ];
  const line = stars.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return `<path d="${line} M54 20 L60 42 L76 44" fill="none" stroke="${M2}" stroke-width="1.2" stroke-dasharray="3 2"/>${stars
    .map(([x, y], i) => sparkle(x, y, i === 4 ? 6 : 4, M))
    .join("")}${sparkle(60, 42, 4, M)}${dots(
    [
      [36, 12, 1],
      [92, 50, 1],
      [8, 18, 1],
      [46, 52, 1],
    ],
    M2,
  )}`;
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export type MotifFamily =
  | "roman"
  | "nature"
  | "mer"
  | "nuit"
  | "policier"
  | "science-fiction"
  | "fantasy"
  | "classique"
  | "historique"
  | "poesie"
  | "theatre"
  | "biographie"
  | "essai"
  | "jeunesse"
  | "bd"
  | "voyage"
  | "ville"
  | "amour"
  | "animaux";

type MotifDef = {
  /** Nom affiché dans le choix de la gravure. */
  label: string;
  svg: string;
  families: readonly MotifFamily[];
  /** Mots du titre (sans accents, minuscules, racines acceptées) qui appellent cette gravure. */
  keywords: readonly string[];
};

const defs = {
  couchant: {
    label: "Soleil couchant",
    families: ["nature", "mer", "voyage", "roman"],
    keywords: ["soleil", "couchant", "aube", "aurore", "crepuscule", "ete", "lumiere", "jour"],
    svg: `<g transform="translate(50 34)" stroke="${M2}" stroke-width="2.4" stroke-linecap="round">${rays(9, 21, 28, -80, 80)}</g><path d="M33 34 A17 17 0 0 1 67 34 Z" fill="${M}"/><g stroke-width="2.4" stroke-linecap="round"><line x1="8" y1="37" x2="92" y2="37" stroke="${M2}"/><line x1="36" y1="42" x2="64" y2="42" stroke="${M}"/><line x1="16" y1="42" x2="28" y2="42" stroke="${M2}"/><line x1="72" y1="42" x2="86" y2="42" stroke="${M2}"/><line x1="40" y1="47" x2="60" y2="47" stroke="${M}"/><line x1="24" y1="47" x2="33" y2="47" stroke="${M2}"/><line x1="67" y1="47" x2="78" y2="47" stroke="${M2}"/><line x1="44" y1="52" x2="56" y2="52" stroke="${M}"/><line x1="47" y1="57" x2="53" y2="57" stroke="${M}"/></g>`,
  },
  montagnes: {
    label: "Montagnes",
    families: ["nature", "voyage"],
    keywords: ["montagne", "sommet", "alpe", "pic", "neige", "steppe", "everest", "vallee", "col"],
    svg: `<circle cx="76" cy="13" r="6" fill="${M}"/><path d="M0 58 L20 30 L32 42 L50 18 L66 38 L76 30 L100 58 Z" fill="${M2}"/><path d="M50 18 L57 27 L53 26 L50 29 L46 25 L43 27 Z" fill="${M}"/><path d="M0 58 L14 44 L26 52 L44 32 L62 52 L72 46 L100 58 Z" fill="${M}"/><path d="M44 32 L50 39 L46 37 L42 40 L39 37 Z" fill="${BG}"/>`,
  },
  nuit: {
    label: "Lune et étoiles",
    families: ["nuit", "poesie", "fantasy"],
    keywords: ["nuit", "lune", "etoile", "reve", "songe", "nocturne", "minuit", "ciel", "sommeil"],
    svg: `<path d="M44 6 A24 24 0 1 0 66 44 A19 19 0 1 1 44 6 Z" fill="${M}"/>${sparkle(78, 20, 8, M)}${sparkle(86, 44, 4, M)}${sparkle(14, 22, 4, M2)}${dots(
      [
        [66, 8, 1.4],
        [92, 28, 1.2],
        [70, 52, 1.3],
        [8, 44, 1.2],
      ],
      M2,
    )}`,
  },
  vagues: {
    label: "Vagues",
    families: ["mer", "voyage"],
    keywords: ["mer", "vague", "ocean", "lieue", "maree", "flot", "rivage", "plage", "ile", "naufrage"],
    svg: seigaiha(),
  },
  arbre: {
    label: "Arbre",
    families: ["nature", "roman"],
    keywords: ["arbre", "foret", "bois", "chene", "racine", "jardin", "verger", "olivier"],
    svg: `<path d="M18 58 C34 50 66 50 82 58 Z" fill="${M2}"/><path d="M48 56 L48 36 L44 30 M48 40 L54 32" stroke="${M2}" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="50" cy="24" r="20" fill="${M}"/><g stroke="${BG}" stroke-width="1.8" stroke-linecap="round" fill="none"><path d="M50 42 L50 10"/><path d="M50 34 L40 26 M50 34 L60 26 M50 26 L42 19 M50 26 L58 19 M50 18 L45 13 M50 18 L55 13"/></g>`,
  },
  envol: {
    label: "Hirondelles",
    families: ["nature", "poesie", "jeunesse"],
    keywords: ["oiseau", "hirondelle", "envol", "vol", "aile", "liberte", "printemps", "migration"],
    svg: `<circle cx="50" cy="38" r="18" fill="${M2}"/><g fill="${M}">${swallow(46, 22, 1.15)}${swallow(70, 34, 0.75)}${swallow(24, 40, 0.6)}${swallow(82, 16, 0.5)}</g>`,
  },
  brin: {
    label: "Fougère",
    families: ["nature", "poesie"],
    keywords: ["feuille", "herbe", "plante", "fougere", "brin", "champ", "prairie"],
    svg: fern(),
  },
  plume: {
    label: "Plume",
    families: ["poesie", "classique", "biographie", "essai"],
    keywords: ["plume", "lettre", "ecrire", "ecrivain", "poeme", "journal", "memoire", "correspondance", "mot"],
    svg: `<path d="M78 4 C56 8 36 24 26 46 L30 48 C40 30 56 16 78 4 Z" fill="${M2}"/><path d="M78 4 C80 20 66 40 36 46 L32 44 C48 34 64 20 78 4 Z" fill="${M}"/><path d="M78 4 C60 18 42 34 22 56" stroke="${BG}" stroke-width="1.6" fill="none"/><path d="M28 49 L20 58" stroke="${M}" stroke-width="2.4" stroke-linecap="round"/><g stroke="${BG}" stroke-width="1.4"><line x1="58" y1="22" x2="66" y2="26"/><line x1="48" y1="31" x2="56" y2="36"/></g>`,
  },
  fenetre: {
    label: "Fenêtre",
    families: ["nuit", "roman", "ville"],
    keywords: ["fenetre", "chambre", "attente", "porte", "seuil", "solitude", "silence"],
    svg: `<path d="M30 58 L30 26 A20 20 0 0 1 70 26 L70 58 Z" fill="${M}"/><path d="M35 58 L35 27 A15 15 0 0 1 65 27 L65 58 Z" fill="${M2}"/><g fill="${M}"><circle cx="56" cy="22" r="4.5"/><circle cx="44" cy="30" r="1.2"/><circle cx="58" cy="38" r="1.1"/><circle cx="42" cy="44" r="1.2"/><path d="M35 58 L35 50 C44 46 56 50 65 46 L65 58 Z"/><rect x="22" y="56" width="56" height="3"/></g>`,
  },
  eventail: {
    label: "Soleil Art déco",
    families: ["classique", "historique", "roman"],
    keywords: ["annee", "folle", "gatsby", "jazz", "fete", "splendeur", "gloire", "eclat"],
    svg: `<g transform="translate(50 56)"><g stroke="${M2}" stroke-width="3" stroke-linecap="round">${rays(11, 22, 50, -90, 90)}</g><path d="M-18 0 A18 18 0 0 1 18 0 Z" fill="${M}"/><path d="M-11 0 A11 11 0 0 1 11 0 Z" fill="${BG}"/><path d="M-6 0 A6 6 0 0 1 6 0 Z" fill="${M}"/></g><rect x="4" y="56" width="92" height="3" fill="${M}"/>`,
  },
  dunes: {
    label: "Dunes",
    families: ["nature", "voyage"],
    keywords: ["desert", "dune", "sable", "sahara", "oasis", "caravane", "chaleur", "sud"],
    svg: `<circle cx="70" cy="14" r="8" fill="${M}"/><path d="M0 40 C16 30 30 30 46 38 C58 44 70 30 100 28 L100 60 L0 60 Z" fill="${M2}"/><path d="M0 50 C20 40 36 42 52 50 C64 56 80 44 100 42 L100 60 L0 60 Z" fill="${M}"/><g stroke="${BG}" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M58 54 C68 50 80 47 94 46"/><path d="M8 54 C18 50 28 49 38 51"/></g>`,
  },
  phare: {
    label: "Phare",
    families: ["mer", "voyage", "nuit"],
    keywords: ["phare", "cote", "port", "bretagne", "tempete", "gardien", "lumiere"],
    svg: `<g fill="${M2}"><path d="M56 21 L96 14 L96 24 Z"/><path d="M44 21 L4 14 L4 24 Z"/><path d="M26 58 C30 50 40 48 50 49 C62 48 72 52 76 58 Z"/></g><g fill="${M}"><path d="M44 26 L46 50 L54 50 L56 26 Z"/><rect x="45" y="17" width="10" height="9"/><path d="M44 17 L50 11 L56 17 Z"/></g><g fill="${BG}"><path d="M44.6 33 L55.4 33 L55.1 37 L44.9 37 Z"/><path d="M45.2 42 L54.8 42 L54.5 46 L45.5 46 Z"/><rect x="47" y="19" width="6" height="5"/></g><g stroke="${M}" stroke-width="2" stroke-linecap="round"><line x1="6" y1="56" x2="18" y2="56"/><line x1="82" y1="56" x2="94" y2="56"/></g>`,
  },

  // ----- Policier -----
  loupe: {
    label: "Loupe",
    families: ["policier", "essai"],
    keywords: ["enquete", "detective", "indice", "mystere", "secret", "verite", "inspecteur", "commissaire", "holmes", "maigret", "affaire"],
    svg: `<circle cx="42" cy="26" r="15" fill="${M2}"/><circle cx="42" cy="26" r="15" fill="none" stroke="${M}" stroke-width="4.5"/><path d="M32 22 A11 11 0 0 1 40 15" stroke="${BG}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M53 37 L72 54" stroke="${M}" stroke-width="7" stroke-linecap="round"/><path d="M53.5 37.5 L57.5 41.5" stroke="${M2}" stroke-width="7.4"/>`,
  },
  cle: {
    label: "Clé",
    families: ["policier", "fantasy", "roman"],
    keywords: ["cle", "serrure", "porte", "secret", "cachee", "enigme", "chambre"],
    svg: `<circle cx="28" cy="30" r="13" fill="${M}"/><circle cx="28" cy="30" r="5.5" fill="${BG}"/><circle cx="28" cy="30" r="9.5" fill="none" stroke="${BG}" stroke-width="1"/><rect x="40" y="27" width="46" height="6" rx="1" fill="${M}"/><path d="M70 33 h5 v9 h-5 Z M79 33 h5 v13 h-5 Z" fill="${M}"/><rect x="44" y="29" width="22" height="2" fill="${M2}"/>`,
  },
  reverbere: {
    label: "Réverbère sous la pluie",
    families: ["policier", "ville", "nuit"],
    keywords: ["rue", "ruelle", "pluie", "brouillard", "londres", "paris", "soir", "ombre", "nuit"],
    svg: `<circle cx="50" cy="16" r="15" fill="${M2}"/><rect x="48.5" y="22" width="3" height="34" fill="${M}"/><path d="M44 56 h12 v3 h-12 Z" fill="${M}"/><path d="M44 10 L56 10 L58 22 L42 22 Z" fill="${M}"/><path d="M46 13 L54 13 L55.5 20 L44.5 20 Z" fill="${BG}"/><path d="M41 10 L50 4 L59 10 Z" fill="${M}"/><g stroke="${M2}" stroke-width="1.4" stroke-linecap="round">${[
      [10, 8],
      [20, 30],
      [14, 46],
      [30, 18],
      [72, 12],
      [84, 30],
      [76, 46],
      [90, 52],
      [26, 54],
      [64, 34],
    ]
      .map(([x, y]) => `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 7}"/>`)
      .join("")}</g>`,
  },
  corbeau: {
    label: "Corbeau",
    families: ["policier", "fantasy", "poesie", "animaux"],
    keywords: ["corbeau", "noir", "mort", "deuil", "presage", "malediction", "sombre"],
    svg: `<path d="M6 48 C30 45 62 47 94 43" stroke="${M2}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M80 44 L88 36" stroke="${M2}" stroke-width="2" stroke-linecap="round"/><path d="M36 46 C32 36 36 24 48 20 C54 13 64 12 68 18 L78 20 L68 24 C67 32 62 40 54 44 L46 46 L36 57 L31 56 L38 46 Z" fill="${M}"/><circle cx="62" cy="18.5" r="1.4" fill="${BG}"/><path d="M42 34 C48 30 54 30 58 34" stroke="${BG}" stroke-width="1.2" fill="none"/><path d="M44 46 L44 50 M52 45 L52 49" stroke="${M}" stroke-width="1.6"/>`,
  },
  empreinte: {
    label: "Empreinte digitale",
    families: ["policier", "essai", "biographie"],
    keywords: ["crime", "meurtre", "coupable", "temoin", "preuve", "identite", "trace", "suspect", "assassin"],
    svg: fingerprint(),
  },

  // ----- Science-fiction -----
  planete: {
    label: "Planète à anneaux",
    families: ["science-fiction", "nuit"],
    keywords: ["planete", "espace", "univers", "cosmos", "galactique", "mars", "saturne", "monde", "astre"],
    svg: `<path d="M18 36 C18 28 82 18 84 26" fill="none" stroke="${M2}" stroke-width="3"/><circle cx="50" cy="30" r="16" fill="${M}"/><path d="M38 22 C44 20 52 20 60 22 M36 30 H64 M38 38 C46 40 54 40 62 38" stroke="${BG}" stroke-width="1.4" fill="none"/><path d="M84 26 C86 34 22 46 18 36" fill="none" stroke="${M2}" stroke-width="3"/>${dots(
      [
        [12, 12, 1.3],
        [88, 46, 1.2],
        [80, 8, 1],
        [22, 52, 1],
      ],
      M,
    )}`,
  },
  fusee: {
    label: "Fusée",
    families: ["science-fiction", "jeunesse"],
    keywords: ["fusee", "lune", "voyage", "astronaute", "espace", "conquete", "decollage", "station"],
    svg: `<path d="M50 4 C60 12 62 26 60 42 L40 42 C38 26 40 12 50 4 Z" fill="${M}"/><circle cx="50" cy="22" r="5" fill="${BG}"/><circle cx="50" cy="22" r="3" fill="${M2}"/><path d="M40 32 L32 46 L40 44 Z M60 32 L68 46 L60 44 Z" fill="${M2}"/><path d="M43 42 L57 42 L54 46 L46 46 Z" fill="${M2}"/><path d="M46 47 C46 52 48 56 50 59 C52 56 54 52 54 47 Z" fill="${M2}"/><path d="M48.5 47 C48.5 50 49.5 52 50 54 C50.5 52 51.5 50 51.5 47 Z" fill="${M}"/>${dots(
      [
        [20, 14, 1.3],
        [80, 10, 1.2],
        [16, 40, 1],
        [84, 36, 1.3],
        [26, 54, 1],
      ],
      M2,
    )}`,
  },
  constellation: {
    label: "Constellation",
    families: ["science-fiction", "nuit", "poesie"],
    keywords: ["etoile", "constellation", "astre", "destin", "signe", "zodiaque", "boussole"],
    svg: constellation(),
  },
  galaxie: {
    label: "Galaxie",
    families: ["science-fiction", "nuit"],
    keywords: ["galaxie", "infini", "fondation", "dune", "hyperion", "trou", "temps", "dimension"],
    svg: galaxy(),
  },

  // ----- Fantasy -----
  chateau: {
    label: "Château",
    families: ["fantasy", "historique", "jeunesse"],
    keywords: ["chateau", "royaume", "roi", "reine", "prince", "princesse", "seigneur", "forteresse", "donjon"],
    svg: `<path d="M20 58 V26 h4 v-4 h4 v4 h4 v-4 h4 v4 h4 V58 Z M60 58 V26 h4 v-4 h4 v4 h4 v-4 h4 v4 h4 V58 Z" fill="${M2}"/><path d="M30 58 V34 h4 v-4 h4 v4 h4 v-4 h4 v4 h4 v-4 h4 v4 h4 v-4 h4 v4 h2 V58 Z" fill="${M}"/><path d="M44 58 V48 A6 6 0 0 1 56 48 V58 Z" fill="${BG}"/><path d="M42 28 V14 h16 v14 Z" fill="${M}"/><path d="M42 14 L50 4 L58 14 Z" fill="${M2}"/><path d="M50 4 V0" stroke="${M}" stroke-width="1"/><path d="M50 0 L56 2 L50 4 Z" fill="${M}"/><rect x="48" y="18" width="4" height="6" rx="2" fill="${BG}"/><rect x="25" y="34" width="3" height="5" fill="${BG}"/><rect x="72" y="34" width="3" height="5" fill="${BG}"/>`,
  },
  epee: {
    label: "Épée",
    families: ["fantasy", "historique"],
    keywords: ["epee", "guerre", "bataille", "chevalier", "combat", "lame", "guerrier", "trone", "heros", "quete"],
    svg: `<path d="M26 58 C30 46 40 42 50 44 C62 42 72 48 76 58 Z" fill="${M2}"/><path d="M48 8 L52 8 L52.5 46 L47.5 46 Z" fill="${M}"/><path d="M50 2 L52 8 L48 8 Z" fill="${M}"/><path d="M49.5 10 V44" stroke="${BG}" stroke-width="0.9"/><rect x="38" y="44" width="24" height="3.5" rx="1.5" fill="${M}"/><rect x="48.2" y="47.5" width="3.6" height="7" fill="${M}"/><circle cx="50" cy="56" r="2.4" fill="${M}"/>`,
  },
  couronne: {
    label: "Couronne",
    families: ["fantasy", "historique", "classique"],
    keywords: ["roi", "reine", "couronne", "empire", "empereur", "trone", "royal", "dynastie", "tsar", "pouvoir"],
    svg: `<path d="M24 44 L20 16 L34 30 L42 10 L50 26 L58 10 L66 30 L80 16 L76 44 Z" fill="${M}"/><rect x="24" y="44" width="52" height="8" rx="1" fill="${M2}"/>${dots(
      [
        [20, 16, 3],
        [42, 10, 3],
        [58, 10, 3],
        [80, 16, 3],
      ],
      M,
    )}${dots(
      [
        [34, 48, 2],
        [50, 48, 2.4],
        [66, 48, 2],
        [50, 36, 3],
      ],
      BG,
    )}`,
  },
  champignons: {
    label: "Champignons",
    families: ["fantasy", "jeunesse", "nature"],
    keywords: ["champignon", "fee", "lutin", "enchante", "magie", "sortilege", "conte", "merveille", "alice"],
    svg: `<path d="M10 58 C30 52 70 52 90 58 Z" fill="${M2}"/><path d="M40 56 C40 46 42 38 44 34 L52 34 C54 38 56 46 56 56 Z" fill="${M2}"/><path d="M24 36 C24 16 72 12 72 36 Z" fill="${M}"/>${dots(
      [
        [38, 24, 3],
        [54, 20, 2.4],
        [62, 30, 2.6],
        [32, 32, 2],
        [47, 31, 1.8],
      ],
      BG,
    )}<path d="M70 57 C70 52 71 48 72 46 L76 46 C77 48 78 52 78 57 Z" fill="${M2}"/><path d="M66 47 C66 38 82 38 82 47 Z" fill="${M}"/>${dots(
      [
        [71, 43, 1.4],
        [77, 42, 1.2],
      ],
      BG,
    )}`,
  },
  tour: {
    label: "Tour du mage",
    families: ["fantasy", "nuit"],
    keywords: ["mage", "sorcier", "magicien", "tour", "ecole", "grimoire", "potter", "merlin", "sorciere"],
    svg: `<path d="M42 58 L44 20 L56 20 L58 58 Z" fill="${M}"/><path d="M40 20 L50 2 L60 20 Z" fill="${M2}"/><path d="M47 30 A3 3 0 0 1 53 30 V36 H47 Z" fill="${BG}"/><rect x="48" y="44" width="4" height="5" rx="2" fill="${BG}"/><path d="M20 58 C30 54 70 54 80 58 Z" fill="${M2}"/><path d="M76 8 A8 8 0 1 0 84 18 A6 6 0 1 1 76 8 Z" fill="${M}"/>${sparkle(24, 14, 4, M)}${sparkle(30, 32, 2.5, M2)}${sparkle(70, 36, 2.5, M2)}`,
  },

  // ----- Classique, historique -----
  colonne: {
    label: "Colonne antique",
    families: ["classique", "historique", "essai"],
    keywords: ["rome", "grece", "antique", "empire", "athenes", "olympe", "dieu", "mythe", "ulysse", "odyssee", "iliade", "cesar"],
    svg: `<rect x="34" y="6" width="32" height="5" fill="${M}"/><path d="M36 11 C36 16 30 14 32 18 H68 C70 14 64 16 64 11 Z" fill="${M}"/><circle cx="33" cy="15" r="2.4" fill="${BG}"/><circle cx="67" cy="15" r="2.4" fill="${BG}"/><rect x="38" y="18" width="24" height="32" fill="${M}"/><g stroke="${BG}" stroke-width="1.4">${[42, 46, 50, 54, 58].map((x) => `<line x1="${x}" y1="20" x2="${x}" y2="48"/>`).join("")}</g><rect x="34" y="50" width="32" height="4" fill="${M}"/><rect x="30" y="54" width="40" height="4" fill="${M2}"/>`,
  },
  sablier: {
    label: "Sablier",
    families: ["classique", "historique", "essai", "science-fiction"],
    keywords: ["temps", "heure", "siecle", "memoire", "eternite", "passe", "souvenir", "horloge", "attente", "jours"],
    svg: `<rect x="32" y="4" width="36" height="5" rx="1.5" fill="${M2}"/><rect x="32" y="51" width="36" height="5" rx="1.5" fill="${M2}"/><path d="M37 9 C37 22 46 26 48 30 C46 34 37 38 37 51 H63 C63 38 54 34 52 30 C54 26 63 22 63 9 Z" fill="none" stroke="${M}" stroke-width="2"/><path d="M41 14 H59 C58 21 52 24 50 28 C48 24 42 21 41 14 Z" fill="${M}"/><path d="M50 30 V46" stroke="${M}" stroke-width="1"/><path d="M40 50 C42 44 46 42 50 42 C54 42 58 44 60 50 Z" fill="${M}"/><rect x="34" y="9" width="2" height="42" fill="${M2}"/><rect x="64" y="9" width="2" height="42" fill="${M2}"/>`,
  },
  lauriers: {
    label: "Lauriers",
    families: ["classique", "historique", "biographie"],
    keywords: ["victoire", "gloire", "prix", "triomphe", "honneur", "heros", "legende", "olympique"],
    svg: laurels(),
  },
  bougie: {
    label: "Bougie",
    families: ["classique", "poesie", "nuit", "historique"],
    keywords: ["bougie", "flamme", "feu", "veillee", "priere", "espoir", "eglise", "chandelle"],
    svg: `<circle cx="50" cy="20" r="16" fill="${M2}"/><circle cx="50" cy="20" r="10" fill="${BG}" opacity="0.35"/><path d="M50 8 C55 15 55 21 50 24 C45 21 45 15 50 8 Z" fill="${M}"/><path d="M50 15 C52 18 52 20 50 22 C48 20 48 18 50 15 Z" fill="${BG}"/><rect x="43" y="25" width="14" height="27" fill="${M}"/><path d="M43 27 C46 30 47 26 49 30 C50 32 52 27 57 28 V25 H43 Z" fill="${M2}"/><path d="M34 52 H66 L62 57 H38 Z" fill="${M2}"/>`,
  },
  horloge: {
    label: "Montre à gousset",
    families: ["classique", "historique", "policier"],
    keywords: ["temps", "montre", "horloge", "heure", "minute", "retard", "seconde", "pendule", "tic"],
    svg: `<path d="M50 9 C44 4 38 6 36 2" stroke="${M2}" stroke-width="1.6" fill="none"/><rect x="47" y="7" width="6" height="5" rx="1" fill="${M}"/><circle cx="50" cy="34" r="22" fill="${M}"/><circle cx="50" cy="34" r="18" fill="${BG}"/><g stroke="${M}" stroke-width="1.6" stroke-linecap="round" transform="translate(50 34)">${rays(12, 14, 17, 0, 360)}</g><path d="M50 34 L50 22 M50 34 L58 38" stroke="${M2}" stroke-width="2.2" stroke-linecap="round"/><circle cx="50" cy="34" r="2" fill="${M2}"/>`,
  },
  encrier: {
    label: "Encrier",
    families: ["classique", "poesie", "biographie", "essai"],
    keywords: ["encre", "ecrivain", "ecriture", "lettre", "livre", "auteur", "manuscrit", "roman", "page"],
    svg: `<path d="M30 58 L34 40 C36 36 64 36 66 40 L70 58 Z" fill="${M}"/><rect x="42" y="30" width="16" height="8" rx="1" fill="${M}"/><path d="M34 46 H66" stroke="${BG}" stroke-width="1.4"/><path d="M50 32 C58 18 72 6 88 2 C84 12 72 24 52 34 Z" fill="${M2}"/><path d="M52 32 C64 22 76 12 88 2" stroke="${BG}" stroke-width="1.1" fill="none"/>`,
  },

  // ----- Poésie, amour -----
  rose: {
    label: "Rose",
    families: ["poesie", "amour", "nature"],
    keywords: ["rose", "fleur", "amour", "jardin", "parfum", "beaute", "printemps", "bouquet"],
    svg: `<path d="M50 58 C50 46 49 38 50 30" stroke="${M2}" stroke-width="2.4" fill="none"/>${leaf(50, 46, 12, -60, M2)}${leaf(50, 40, 11, 60, M2)}<circle cx="50" cy="20" r="14" fill="${M}"/><g fill="none" stroke="${BG}" stroke-width="1.5" stroke-linecap="round"><path d="M50 14 C54 14 56 18 53 21 C50 24 46 22 46 18 C46 13 52 10 57 13 C62 17 60 25 54 28 C47 31 40 27 39 20"/><path d="M42 12 C40 16 40 22 43 26"/></g>`,
  },
  papillon: {
    label: "Papillon",
    families: ["poesie", "nature", "jeunesse"],
    keywords: ["papillon", "metamorphose", "leger", "ete", "liberte", "chrysalide", "insouciance"],
    svg: `<g fill="${M}"><path d="M48 28 C40 10 20 6 18 16 C16 26 32 30 48 30 Z"/><path d="M52 28 C60 10 80 6 82 16 C84 26 68 30 52 30 Z"/></g><g fill="${M2}"><path d="M48 32 C34 34 24 42 28 50 C32 56 44 46 48 34 Z"/><path d="M52 32 C66 34 76 42 72 50 C68 56 56 46 52 34 Z"/></g>${dots(
      [
        [28, 17, 3],
        [72, 17, 3],
        [34, 46, 2],
        [66, 46, 2],
      ],
      BG,
    )}<rect x="48.5" y="22" width="3" height="22" rx="1.5" fill="${M}"/><path d="M49 22 C46 14 44 12 41 11 M51 22 C54 14 56 12 59 11" stroke="${M}" stroke-width="1.2" fill="none"/>`,
  },
  coeur: {
    label: "Cœur",
    families: ["amour", "poesie", "roman"],
    keywords: ["amour", "coeur", "aimer", "passion", "amant", "baiser", "mariage", "tendresse", "romance"],
    svg: `<path d="M50 56 C30 42 18 32 18 20 C18 10 28 4 36 6 C42 7 47 11 50 16 C53 11 58 7 64 6 C72 4 82 10 82 20 C82 32 70 42 50 56 Z" fill="${M}"/><path d="M50 46 C37 37 28 30 28 21 C28 15 33 12 38 13 C43 14 47 18 50 23 C53 18 57 14 62 13 C67 12 72 15 72 21 C72 30 63 37 50 46 Z" fill="none" stroke="${BG}" stroke-width="1.6"/><path d="M6 44 L94 10" stroke="${M2}" stroke-width="2"/><path d="M94 10 L86 9 L88 14 Z M6 44 L10 38 M6 44 L12 46" fill="${M2}" stroke="${M2}" stroke-width="2"/>`,
  },
  coquelicots: {
    label: "Coquelicots",
    families: ["poesie", "nature", "historique"],
    keywords: ["coquelicot", "champ", "ete", "campagne", "guerre", "souvenir", "prairie"],
    svg: `<path d="M34 58 C34 46 30 36 32 26 M64 58 C64 48 68 40 66 30 M50 58 C50 50 52 44 50 38" stroke="${M2}" stroke-width="2" fill="none"/><path d="M22 26 C20 14 32 8 38 14 C44 10 48 20 42 26 C40 32 26 32 22 26 Z" fill="${M}"/><path d="M56 30 C54 20 64 14 70 20 C76 18 78 28 72 32 C68 36 58 36 56 30 Z" fill="${M}"/>${dots(
      [
        [32, 22, 2.8],
        [66, 26, 2.6],
      ],
      BG,
    )}<circle cx="50" cy="36" r="3.4" fill="${M}"/>${leaf(34, 48, 9, -55, M2)}${leaf(64, 50, 9, 55, M2)}`,
  },

  // ----- Théâtre -----
  masques: {
    label: "Masques",
    families: ["theatre", "classique"],
    keywords: ["comedie", "tragedie", "theatre", "scene", "acteur", "masque", "drame", "piece", "farce", "moliere"],
    svg: `<path d="M18 10 C26 6 40 6 46 10 C48 24 44 38 32 42 C20 38 16 24 18 10 Z" fill="${M}"/><g fill="${BG}"><path d="M24 18 C26 15 30 15 32 18 C30 20 26 20 24 18 Z"/><path d="M36 18 C38 15 42 15 44 18 C42 20 38 20 36 18 Z" transform="translate(-2 0)"/><path d="M26 28 C30 34 36 34 40 28 C36 30 30 30 26 28 Z"/></g><path d="M54 18 C60 14 74 14 82 18 C84 32 80 46 68 50 C56 46 52 32 54 18 Z" fill="${M2}"/><g fill="${BG}"><path d="M60 28 C62 25 66 25 68 28 C66 27 62 27 60 28 Z"/><path d="M72 28 C74 25 78 25 80 28 C78 27 74 27 72 28 Z" transform="translate(-2 0)"/><path d="M62 42 C66 36 72 36 76 42 C72 40 66 40 62 42 Z"/></g><path d="M46 12 C52 8 54 4 60 4" stroke="${M}" stroke-width="1.4" fill="none"/>`,
  },
  rideau: {
    label: "Rideau de scène",
    families: ["theatre"],
    keywords: ["scene", "rideau", "spectacle", "opera", "cirque", "acte", "representation", "public"],
    svg: `<rect x="10" y="54" width="80" height="4" fill="${M2}"/><path d="M12 4 H48 C40 20 30 34 16 40 C14 46 18 52 12 54 Z" fill="${M}"/><path d="M88 4 H52 C60 20 70 34 84 40 C86 46 82 52 88 54 Z" fill="${M}"/><g stroke="${BG}" stroke-width="1.2" fill="none"><path d="M22 6 C24 18 22 30 16 40"/><path d="M34 6 C34 16 30 26 24 34"/><path d="M78 6 C76 18 78 30 84 40"/><path d="M66 6 C66 16 70 26 76 34"/></g><path d="M8 2 H92 V8 C86 12 80 8 74 12 C68 8 62 12 56 8 C50 12 44 8 38 12 C32 8 26 12 20 8 C14 12 10 8 8 10 Z" fill="${M2}"/>${sparkle(50, 36, 5, M2)}`,
  },

  // ----- Biographie, essai -----
  profil: {
    label: "Camée",
    families: ["biographie", "classique", "historique"],
    keywords: ["vie", "memoire", "portrait", "biographie", "souvenir", "autobiographie", "enfance", "jeunesse", "promesse", "mere", "pere"],
    svg: `<ellipse cx="50" cy="30" rx="20" ry="26" fill="${M2}"/><ellipse cx="50" cy="30" rx="17" ry="23" fill="none" stroke="${BG}" stroke-width="1"/><path d="M44 50 C44 44 42 42 41 40 C38 39 38 37 40 36 C38 35 39 33 40 33 L39 30 L36 29 L40 24 C40 16 46 10 54 11 C61 12 64 18 63 26 C62 32 58 36 58 42 C60 44 62 46 64 50 Z" fill="${M}"/><path d="M54 14 C58 16 60 20 60 24" stroke="${BG}" stroke-width="1" fill="none"/>`,
  },
  ampoule: {
    label: "Ampoule",
    families: ["essai", "science-fiction", "jeunesse"],
    keywords: ["idee", "pensee", "invention", "genie", "science", "esprit", "intelligence", "cerveau", "penser", "comprendre"],
    svg: `<g transform="translate(50 24)" stroke="${M2}" stroke-width="2.4" stroke-linecap="round">${rays(7, 20, 26, -90, 90)}</g><path d="M50 8 C40 8 34 16 34 24 C34 32 41 36 42 42 H58 C59 36 66 32 66 24 C66 16 60 8 50 8 Z" fill="${M}"/><path d="M45 42 L47 28 L50 32 L53 28 L55 42" stroke="${BG}" stroke-width="1.4" fill="none"/><rect x="42" y="43" width="16" height="4" rx="1" fill="${M2}"/><rect x="43" y="48" width="14" height="4" rx="1" fill="${M2}"/><path d="M46 53 H54 L52 57 H48 Z" fill="${M}"/>`,
  },
  balance: {
    label: "Balance",
    families: ["essai", "historique", "policier"],
    keywords: ["justice", "loi", "proces", "droit", "juge", "verdict", "politique", "democratie", "contrat", "social", "liberte"],
    svg: `<rect x="48.5" y="8" width="3" height="44" fill="${M}"/><path d="M36 58 C36 52 42 50 50 50 C58 50 64 52 64 58 Z" fill="${M2}"/><circle cx="50" cy="8" r="3" fill="${M}"/><path d="M16 14 H84" stroke="${M}" stroke-width="2.4" stroke-linecap="round"/><path d="M20 14 L12 32 M20 14 L28 32 M80 14 L72 32 M80 14 L88 32" stroke="${M2}" stroke-width="1"/><path d="M10 32 H30 C30 38 10 38 10 32 Z M70 32 H90 C90 38 70 38 70 32 Z" fill="${M}"/>`,
  },
  oeil: {
    label: "Œil",
    families: ["essai", "policier", "science-fiction"],
    keywords: ["oeil", "regard", "voir", "vision", "surveillance", "big", "brother", "observer", "aveugle", "lumiere", "1984"],
    svg: `<g transform="translate(50 30)" stroke="${M2}" stroke-width="2" stroke-linecap="round">${rays(9, 24, 29, -60, 60)}${rays(9, 24, 29, 120, 240)}</g><path d="M14 30 C26 12 74 12 86 30 C74 48 26 48 14 30 Z" fill="${M}"/><circle cx="50" cy="30" r="12" fill="${M2}"/><circle cx="50" cy="30" r="5.5" fill="${BG}"/><circle cx="54" cy="26" r="2.2" fill="${M}"/>`,
  },

  // ----- Jeunesse, BD -----
  "cerf-volant": {
    label: "Cerf-volant",
    families: ["jeunesse", "nature"],
    keywords: ["vent", "enfance", "jeu", "cerf", "volant", "vacances", "ete", "enfant", "petit"],
    svg: `<path d="M62 4 L78 20 L62 38 L46 20 Z" fill="${M}"/><path d="M62 4 L62 38 M46 20 L78 20" stroke="${BG}" stroke-width="1.4"/><path d="M62 4 L78 20 L62 20 Z" fill="${M2}"/><path d="M62 38 C56 44 60 48 50 50 C40 52 38 46 30 50 C22 54 18 52 12 56" stroke="${M}" stroke-width="1.3" fill="none"/><g fill="${M2}"><path d="M56 44 l-4 -3 l1 5 Z M56 44 l4 -1 l-3 4 Z"/><path d="M40 50 l-4 -3 l1 5 Z M40 50 l4 -1 l-3 4 Z"/><path d="M24 52 l-4 -3 l1 5 Z M24 52 l4 -1 l-3 4 Z"/></g>`,
  },
  "bateau-papier": {
    label: "Bateau en papier",
    families: ["jeunesse", "mer", "voyage"],
    keywords: ["bateau", "papier", "enfance", "riviere", "naviguer", "petit", "prince", "voyage", "aventure"],
    svg: `<path d="M22 38 H78 L68 48 H32 Z" fill="${M}"/><path d="M36 38 L50 12 L64 38 Z" fill="${M2}"/><path d="M50 12 L50 38" stroke="${BG}" stroke-width="1.4"/><path d="M22 38 L36 38 L50 12 Z" fill="${M}" opacity="0.85"/><g fill="none" stroke="${M2}" stroke-width="2" stroke-linecap="round"><path d="M10 52 C18 48 26 56 34 52 S50 48 58 52 S74 56 82 52 S90 50 92 51"/><path d="M20 58 C28 54 36 60 44 57 S60 54 68 57"/></g>`,
  },
  montgolfiere: {
    label: "Montgolfière",
    families: ["jeunesse", "voyage"],
    keywords: ["voyage", "ballon", "tour", "monde", "jours", "quatre", "vingts", "ciel", "aventure", "decouverte"],
    svg: `<path d="M50 4 C64 4 72 14 72 24 C72 34 60 40 56 46 H44 C40 40 28 34 28 24 C28 14 36 4 50 4 Z" fill="${M}"/><path d="M50 4 C44 10 42 18 42 26 C42 34 46 40 47 46 H53 C54 40 58 34 58 26 C58 18 56 10 50 4 Z" fill="${M2}"/><path d="M29 22 H71" stroke="${BG}" stroke-width="1.6"/><path d="M45 46 L46 52 M55 46 L54 52" stroke="${M}" stroke-width="1"/><rect x="45" y="52" width="10" height="6" rx="1" fill="${M2}"/><path d="M12 20 C16 16 22 18 24 20 C26 18 30 18 32 21 H10 Z M76 40 C80 36 86 38 88 40 C90 38 94 38 95 41 H74 Z" fill="${M2}"/>`,
  },
  bulle: {
    label: "Bulle",
    families: ["bd", "jeunesse"],
    keywords: ["bd", "aventure", "tintin", "asterix", "manga", "comics", "heros", "super"],
    svg: `<path d="M18 10 H82 C86 10 88 12 88 16 V38 C88 42 86 44 82 44 H44 L30 56 L32 44 H18 C14 44 12 42 12 38 V16 C12 12 14 10 18 10 Z" fill="${M}"/><path d="M20 16 H80 V38 H20 Z" fill="none" stroke="${BG}" stroke-width="1" stroke-dasharray="2 2"/>${dots(
      [
        [38, 27, 3.4],
        [50, 27, 3.4],
        [62, 27, 3.4],
      ],
      M2,
    )}`,
  },

  // ----- Voyage, mer -----
  voilier: {
    label: "Voilier",
    families: ["mer", "voyage", "classique"],
    keywords: ["bateau", "navire", "voile", "pirate", "capitaine", "marin", "traversee", "ile", "tresor", "baleinier"],
    svg: `<path d="M48 6 L48 40 L22 40 Z" fill="${M}"/><path d="M52 10 L52 40 L76 40 C72 28 64 16 52 10 Z" fill="${M2}"/><path d="M50 4 V42" stroke="${M}" stroke-width="2"/><path d="M50 4 L58 6 L50 8 Z" fill="${M}"/><path d="M18 42 H84 L76 50 H26 Z" fill="${M}"/><g fill="none" stroke="${M2}" stroke-width="2" stroke-linecap="round"><path d="M6 55 C14 51 22 58 30 55 S46 51 54 55 S70 58 78 55 S90 52 94 54"/></g>`,
  },
  ancre: {
    label: "Ancre",
    families: ["mer", "voyage", "historique"],
    keywords: ["ancre", "marin", "port", "escale", "navire", "matelot", "amarre", "naufrage", "capitaine"],
    svg: `<circle cx="50" cy="8" r="4.5" fill="none" stroke="${M}" stroke-width="2.6"/><rect x="48" y="12" width="4" height="40" fill="${M}"/><rect x="38" y="18" width="24" height="4" rx="2" fill="${M}"/><path d="M26 38 C28 50 40 56 50 56 C60 56 72 50 74 38" stroke="${M}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 40 L26 32 L32 40 Z M80 40 L74 32 L68 40 Z" fill="${M}"/><path d="M56 16 C70 20 72 36 60 44 C52 50 64 54 70 50" stroke="${M2}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  },
  boussole: {
    label: "Rose des vents",
    families: ["voyage", "mer", "historique"],
    keywords: ["nord", "sud", "est", "ouest", "boussole", "carte", "chemin", "route", "exploration", "explorateur", "cap"],
    svg: compass(),
  },

  // ----- Animaux -----
  loup: {
    label: "Loup",
    families: ["animaux", "nature", "nuit"],
    keywords: ["loup", "louve", "meute", "steppe", "sauvage", "croc", "hurlement", "fauve"],
    svg: `<circle cx="70" cy="16" r="11" fill="${M2}"/><path d="M14 58 C22 50 34 48 44 50 C56 48 70 52 82 58 Z" fill="${M2}"/><path d="M36 52 C34 44 36 36 40 32 C40 26 42 20 46 16 L44 8 L50 13 C53 10 56 6 60 4 C58 9 58 12 60 14 L56 18 C55 22 52 26 50 30 C54 36 58 44 58 52 L54 52 C54 46 52 42 50 40 L48 52 L44 52 L45 42 C42 44 40 48 40 52 Z" fill="${M}"/><path d="M36 52 C28 50 24 44 26 38 C28 44 32 46 37 46 Z" fill="${M}"/><circle cx="52" cy="13" r="1" fill="${BG}"/>`,
  },
  chat: {
    label: "Chat",
    families: ["animaux", "jeunesse", "roman"],
    keywords: ["chat", "chaton", "felin", "matou", "moustache", "minou"],
    svg: `<path d="M38 56 C32 50 32 38 38 30 C36 24 38 18 42 14 L42 4 L48 10 C50 9 54 9 56 10 L62 4 L62 14 C66 18 68 24 66 30 C72 38 72 50 66 56 Z" fill="${M}"/><path d="M66 54 C78 54 84 46 80 38 C78 34 82 30 86 32" stroke="${M}" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="${BG}"><path d="M44 20 C45 18 48 18 49 20 C48 22 45 22 44 20 Z"/><path d="M55 20 C56 18 59 18 60 20 C59 22 56 22 55 20 Z"/><path d="M51 25 L53 25 L52 26.5 Z"/></g><g stroke="${M2}" stroke-width="1"><path d="M44 26 L34 25 M44 28 L35 30 M60 26 L70 25 M60 28 L69 30"/></g><path d="M34 58 H70" stroke="${M2}" stroke-width="2"/>`,
  },
  hibou: {
    label: "Hibou",
    families: ["animaux", "nuit", "essai", "jeunesse"],
    keywords: ["hibou", "chouette", "sagesse", "savoir", "nuit", "foret", "philosophie", "ecole"],
    svg: `<path d="M10 50 C30 48 70 48 92 46" stroke="${M2}" stroke-width="3" stroke-linecap="round"/><path d="M36 48 C30 40 30 24 36 16 L34 6 L42 12 C46 11 54 11 58 12 L66 6 L64 16 C70 24 70 40 64 48 Z" fill="${M}"/><circle cx="43" cy="22" r="6" fill="${BG}"/><circle cx="57" cy="22" r="6" fill="${BG}"/><circle cx="43" cy="22" r="2.8" fill="${M2}"/><circle cx="57" cy="22" r="2.8" fill="${M2}"/><path d="M48 27 L52 27 L50 31 Z" fill="${M2}"/><g fill="none" stroke="${BG}" stroke-width="1.2"><path d="M42 36 l2 2 l2 -2 M48 36 l2 2 l2 -2 M54 36 l2 2 l2 -2 M45 41 l2 2 l2 -2 M51 41 l2 2 l2 -2"/></g><path d="M44 48 v3 M48 48 v3 M52 48 v3 M56 48 v3" stroke="${M}" stroke-width="1.4"/>`,
  },
  cerf: {
    label: "Cerf",
    families: ["animaux", "nature", "fantasy"],
    keywords: ["cerf", "biche", "chasse", "foret", "faon", "bois", "roi", "sauvage"],
    svg: `<g fill="none" stroke="${M2}" stroke-width="2.4" stroke-linecap="round"><path d="M44 22 C40 16 34 12 28 4 M36 12 L28 14 M32 8 L24 8 M40 17 L34 20"/><path d="M56 22 C60 16 66 12 72 4 M64 12 L72 14 M68 8 L76 8 M60 17 L66 20"/></g><path d="M40 24 L36 20 L42 22 C44 20 56 20 58 22 L64 20 L60 24 C62 30 58 40 54 48 C52 52 48 52 46 48 C42 40 38 30 40 24 Z" fill="${M}"/><circle cx="45" cy="30" r="1.6" fill="${BG}"/><circle cx="55" cy="30" r="1.6" fill="${BG}"/><path d="M47 47 C48 49 52 49 53 47" stroke="${BG}" stroke-width="1.2" fill="none"/><path d="M30 58 C40 52 60 52 70 58 Z" fill="${M2}"/>`,
  },
  baleine: {
    label: "Baleine",
    families: ["animaux", "mer", "classique"],
    keywords: ["baleine", "moby", "cachalot", "ocean", "abysse", "profondeur", "geant", "dick"],
    svg: `<path d="M14 36 C16 24 34 18 52 20 C68 22 78 30 80 38 L90 30 C92 36 90 42 86 44 L92 50 C86 52 80 48 78 44 C70 50 54 52 38 50 C22 48 12 44 14 36 Z" fill="${M}"/><path d="M16 40 C30 46 54 48 74 42" stroke="${BG}" stroke-width="1.2" fill="none"/><path d="M18 44 C30 50 50 50 66 47" stroke="${BG}" stroke-width="1" fill="none"/><circle cx="26" cy="34" r="1.6" fill="${BG}"/><path d="M34 18 C32 12 28 10 24 10 M34 18 C36 12 40 10 44 10 M34 18 V8" stroke="${M2}" stroke-width="1.8" fill="none" stroke-linecap="round"/><g fill="none" stroke="${M2}" stroke-width="2" stroke-linecap="round"><path d="M6 57 C14 53 22 59 30 56 S46 53 54 56 S70 59 78 56 S90 53 94 55"/></g>`,
  },
  poisson: {
    label: "Poisson",
    families: ["animaux", "mer", "jeunesse"],
    keywords: ["poisson", "peche", "pecheur", "riviere", "lac", "eau", "aquarium", "carpe", "truite", "vieil", "homme"],
    svg: `<path d="M22 30 C30 16 58 12 72 30 C58 48 30 44 22 30 Z" fill="${M}"/><path d="M70 30 L88 18 L84 30 L88 42 Z" fill="${M2}"/><circle cx="32" cy="27" r="2.6" fill="${BG}"/><circle cx="32" cy="27" r="1.2" fill="${M2}"/><path d="M40 20 C44 26 44 34 40 40" stroke="${BG}" stroke-width="1.4" fill="none"/><g fill="none" stroke="${BG}" stroke-width="1">${[48, 55, 62]
      .map((x) => `<path d="M${x} 22 C${x + 3} 26 ${x + 3} 34 ${x} 38"/>`)
      .join("")}</g><path d="M42 16 C48 10 56 10 60 18 Z" fill="${M2}"/>${dots(
      [
        [14, 22, 1.6],
        [10, 14, 2.2],
        [16, 8, 1.2],
      ],
      M2,
    )}`,
  },

  // ----- Ville, maison -----
  maison: {
    label: "Maison",
    families: ["ville", "roman", "jeunesse"],
    keywords: ["maison", "foyer", "famille", "village", "retour", "enfance", "toit", "demeure", "chez"],
    svg: `<path d="M64 8 H70 V20 L64 16 Z" fill="${M2}"/><path d="M66 6 C64 2 70 2 68 -2 M70 4 C72 0 76 2 74 -2" stroke="${M2}" stroke-width="1.4" fill="none"/><path d="M26 30 L50 10 L74 30 Z" fill="${M2}"/><rect x="30" y="30" width="40" height="26" fill="${M}"/><rect x="45" y="42" width="10" height="14" fill="${BG}"/><rect x="35" y="35" width="8" height="8" fill="${M2}"/><rect x="57" y="35" width="8" height="8" fill="${M2}"/><path d="M39 35 V43 M35 39 H43 M61 35 V43 M57 39 H65" stroke="${M}" stroke-width="1"/><path d="M14 58 C30 54 70 54 86 58 Z" fill="${M2}"/>`,
  },
  ville: {
    label: "Ville",
    families: ["ville", "roman", "policier"],
    keywords: ["ville", "paris", "new", "york", "londres", "metropole", "rue", "quartier", "cite", "capitale", "urbain"],
    svg: `<g fill="${M2}"><rect x="8" y="26" width="14" height="32"/><rect x="40" y="14" width="12" height="44"/><rect x="72" y="22" width="16" height="36"/></g><g fill="${M}"><rect x="20" y="34" width="14" height="24"/><rect x="32" y="22" width="10" height="36"/><rect x="52" y="30" width="12" height="28"/><rect x="62" y="8" width="10" height="50"/><path d="M62 8 L67 2 L72 8 Z"/><rect x="86" y="38" width="10" height="20"/></g><g fill="${BG}">${[
      [23, 38],
      [28, 38],
      [23, 44],
      [35, 26],
      [35, 32],
      [35, 44],
      [55, 34],
      [59, 40],
      [55, 46],
      [65, 14],
      [65, 22],
      [68, 30],
      [65, 38],
      [89, 42],
    ]
      .map(([x, y]) => `<rect x="${x}" y="${y}" width="2.6" height="3"/>`)
      .join("")}</g><rect x="4" y="57" width="92" height="2" fill="${M}"/>`,
  },
  pont: {
    label: "Pont",
    families: ["ville", "voyage", "historique"],
    keywords: ["pont", "riviere", "fleuve", "seine", "rive", "traverser", "passage", "quai"],
    svg: `<path d="M2 18 H98 V40 H90 A13 13 0 0 0 64 40 H60 A10 10 0 0 0 40 40 H36 A13 13 0 0 0 10 40 H2 Z" fill="${M}"/><path d="M2 18 H98 V22 H2 Z" fill="${M2}"/><g fill="${BG}">${[8, 20, 32, 44, 56, 68, 80, 92].map((x) => `<rect x="${x - 2}" y="12" width="4" height="6" fill="${M}"/>`).join("")}</g><rect x="2" y="10" width="96" height="2.4" fill="${M}"/><g fill="none" stroke="${BG}" stroke-width="1"><path d="M13 40 A10 10 0 0 1 33 40 M43 40 A7 7 0 0 1 57 40 M67 40 A10 10 0 0 1 87 40"/></g><g fill="none" stroke="${M2}" stroke-width="1.8" stroke-linecap="round"><path d="M12 46 A11 7 0 0 0 34 46 M42 46 A8 5 0 0 0 58 46 M66 46 A11 7 0 0 0 88 46"/><path d="M6 54 H22 M32 52 H46 M58 54 H74 M82 52 H94"/></g>`,
  },
  train: {
    label: "Train à vapeur",
    families: ["voyage", "historique", "policier"],
    keywords: ["train", "gare", "orient", "express", "voyage", "locomotive", "rail", "wagon", "quai", "transsiberien"],
    svg: `<g fill="${M2}"><circle cx="22" cy="8" r="5"/><circle cx="32" cy="6" r="4"/><circle cx="14" cy="14" r="3.4"/></g><rect x="22" y="14" width="7" height="10" fill="${M}"/><path d="M16 24 H52 V42 H16 Z" fill="${M}"/><path d="M48 14 H72 V42 H48 Z" fill="${M}"/><rect x="54" y="18" width="12" height="9" fill="${BG}"/><path d="M44 12 H76 V15 H44 Z" fill="${M2}"/><path d="M8 42 L16 34 V42 Z" fill="${M2}"/><rect x="74" y="28" width="18" height="14" fill="${M2}"/><g fill="${M2}"><circle cx="26" cy="46" r="6"/><circle cx="44" cy="46" r="6"/><circle cx="62" cy="47" r="5"/><circle cx="83" cy="47" r="4"/></g><g fill="${BG}"><circle cx="26" cy="46" r="2"/><circle cx="44" cy="46" r="2"/></g><rect x="4" y="53" width="92" height="2" fill="${M}"/><path d="M26 46 H44" stroke="${M}" stroke-width="2"/>`,
  },
  ble: {
    label: "Épis de blé",
    families: ["nature", "historique", "roman"],
    keywords: ["ble", "terre", "paysan", "moisson", "campagne", "ferme", "recolte", "germinal", "village", "pain"],
    svg: (() => {
      const ear = (x: number, rot: number, fill: string) => {
        let grains = "";
        for (let i = 0; i < 6; i++) {
          grains += leaf(-0.6, -16 - i * 5, 8.5, -30, fill) + leaf(0.6, -16 - i * 5, 8.5, 30, fill);
        }
        return `<g transform="translate(${x} 58) rotate(${rot})"><path d="M0 0 V-46" stroke="${fill}" stroke-width="2"/>${grains}${leaf(0, -44, 9, 0, fill)}</g>`;
      };
      return ear(36, -20, M2) + ear(64, 20, M2) + ear(50, 0, M);
    })(),
  },
} satisfies Record<string, MotifDef>;

export type CoverMotif = keyof typeof defs;

/** Toutes les gravures, dans l'ordre du catalogue. */
export const COVER_MOTIFS = Object.keys(defs) as CoverMotif[];

export const MOTIFS: Record<CoverMotif, MotifDef> = defs;

export function isCoverMotif(value: string | null | undefined): value is CoverMotif {
  return Boolean(value) && Object.hasOwn(defs, value!);
}
