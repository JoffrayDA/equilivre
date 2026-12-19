import "server-only";
import { authorShort } from "@/lib/covers/authorShort";
import { coverMotif, coverPalette } from "@/lib/covers/hash";
import { fitAuthor, fitTitle } from "@/lib/covers/titleFit";
import { CoverMotif } from "./CoverMotif";
import styles from "./covers.module.css";

type Props = {
  title: string;
  author?: string | null;
  /** Laisse de la place en haut à droite pour le marque-page. */
  withBookmark?: boolean;
  /** Genre du livre : oriente le choix de la gravure. */
  genre?: string | null;
  /** Gravure choisie à la main. */
  motif?: string | null;
};

export function GeneratedCover({ title, author, withBookmark, genre, motif }: Props) {
  const palette = coverPalette(title);
  const fitted = fitTitle(title, withBookmark);
  const shortAuthor = authorShort(author);
  const fittedAuthor = shortAuthor ? fitAuthor(shortAuthor) : null;
  const style = {
    "--bg": `var(--cover-${palette}-bg)`,
    "--ink": `var(--cover-${palette}-ink)`,
    "--motif": `var(--cover-${palette}-motif)`,
    "--motif-2": `var(--cover-${palette}-motif-2)`,
  } as React.CSSProperties;

  return (
    <div className={`${styles.cover} ${styles.generated}`} style={style}>
      <p
        className={styles.title}
        data-size={fitted.size}
        data-bookmark={withBookmark || undefined}
        title={fitted.truncated ? title : undefined}
      >
        {fitted.text}
      </p>
      <div className={styles.motif}>
        <CoverMotif name={coverMotif(title, genre, motif)} />
      </div>
      {fittedAuthor ? (
        <p
          className={styles.author}
          data-size={fittedAuthor.size}
          data-wrap={fittedAuthor.wrap || undefined}
          title={fittedAuthor.text !== author ? author ?? undefined : undefined}
        >
          {fittedAuthor.text}
        </p>
      ) : null}
    </div>
  );
}
