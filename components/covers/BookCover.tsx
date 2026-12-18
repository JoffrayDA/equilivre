"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark } from "./Bookmark";
import { GeneratedCover } from "./GeneratedCover";
import styles from "./covers.module.css";

export type CoverBook = {
  title: string;
  author?: string | null;
  coverUrl?: string | null;
  favorite?: boolean;
};

/** En dessous, l'image est un pixel de remplacement (ex. Open Library sans couverture). */
const MIN_REAL_WIDTH = 10;

/**
 * Couverture à hauteur fixe. Une image garde son format (largeur libre, bornée) ;
 * sans image ou si elle ne charge pas, on dessine une couverture avec le titre.
 */
export function BookCover({ book }: { book: CoverBook }) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // L'image a pu échouer avant que React ne s'attache à la page : on revérifie.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth < MIN_REAL_WIDTH) setFailed(true);
  }, []);

  const showImage = Boolean(book.coverUrl) && !failed;

  return (
    <div className={styles.frame}>
      {showImage ? (
        <div className={`${styles.cover} ${styles.image}`}>
          {/* <img> plutôt que next/image : couvertures externes aux dimensions inconnues. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={book.coverUrl!}
            alt={`Couverture de ${book.title}`}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth < MIN_REAL_WIDTH) setFailed(true);
            }}
          />
        </div>
      ) : (
        <GeneratedCover title={book.title} author={book.author} withBookmark={book.favorite} />
      )}
      {book.favorite ? (
        <>
          <Bookmark />
          <span className="visually-hidden">Coup de cœur</span>
        </>
      ) : null}
    </div>
  );
}
