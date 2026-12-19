import { MOTIFS, type CoverMotif as CoverMotifName } from "@/lib/covers/motifs";

/** Gravure au centre d'une couverture dessinée (dessins du catalogue lib/covers/motifs.ts, écrits par nous). */
export function CoverMotif({ name }: { name: CoverMotifName }) {
  return (
    <svg
      viewBox="0 0 100 60"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      dangerouslySetInnerHTML={{ __html: MOTIFS[name].svg }}
    />
  );
}
