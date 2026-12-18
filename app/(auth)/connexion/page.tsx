import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/layout/Logo";
import { LoginForm } from "@/components/auth/LoginForm";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Connexion" };

export default function ConnexionPage() {
  return (
    <>
      <header className={styles.brand}>
        <Logo size={64} />
        <h1 className={styles.name}>{APP_NAME}</h1>
        <p className={styles.tagline}>{APP_TAGLINE}</p>
      </header>
      {/* Le formulaire lit ?suite= dans l'URL : rendu côté navigateur. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
