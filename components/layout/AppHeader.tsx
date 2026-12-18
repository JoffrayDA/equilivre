import Link from "next/link";
import { APP_NAME } from "@/lib/app";
import { Logo } from "./Logo";
import styles from "./AppHeader.module.css";

export function AppHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <Logo />
        <span className={styles.name}>{APP_NAME}</span>
      </Link>
      <Link href="/ajouter" className={styles.add} aria-label="Ajouter un livre">
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </Link>
    </header>
  );
}
