import type { Metadata } from "next";
import { ImportForm } from "@/components/books/ImportForm";
import { PageTitle } from "@/components/layout/PageTitle";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Mes données" };

export default function DonneesPage() {
  return (
    <>
      <PageTitle>Mes données</PageTitle>

      <section className={styles.section}>
        <h2 className={styles.heading}>Sauvegarder</h2>
        <p className={styles.text}>
          Toute votre bibliothèque (lectures, livres en cours, envies) dans un fichier CSV, lisible par Excel ou Numbers.
        </p>
        {/* Lien simple : le navigateur télécharge le fichier. */}
        <a href="/export" download className={styles.button}>
          Télécharger mes données
        </a>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Importer</h2>
        <p className={styles.text}>
          Un fichier exporté depuis Équilivre, ou depuis Goodreads (Mes livres → Import and export → Export Library). Les
          livres déjà présents ne sont pas recréés.
        </p>
        <ImportForm />
      </section>
    </>
  );
}
