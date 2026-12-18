import { authorShort } from "@/lib/covers/authorShort";
import { coverMotif, coverPalette } from "@/lib/covers/hash";
import { isLongTitle } from "@/lib/covers/titleSize";
import { CoverMotif } from "./CoverMotif";
import styles from "./covers.module.css";

type Props = {
  title: string;
  author?: string | null;
  /** Laisse de la place en haut à droite pour le marque-page. */
  withBookmark?: boolean;
};

export function GeneratedCover({ title, author, withBookmark }: Props) {
  const palette = coverPalette(title);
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
        data-long={isLongTitle(title, withBookmark) || undefined}
        data-bookmark={withBookmark || undefined}
      >
        {title}
      </p>
      <div className={styles.motif}>
        <CoverMotif name={coverMotif(title)} />
      </div>
      {author ? <p className={styles.author}>{authorShort(author)}</p> : null}
    </div>
  );
}
