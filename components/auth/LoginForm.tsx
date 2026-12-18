"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { seConnecter, type LoginState } from "@/lib/auth/actions";
import styles from "./LoginForm.module.css";

const INITIAL: LoginState = { error: null, email: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(seConnecter, INITIAL);
  const suite = useSearchParams().get("suite") ?? "/";

  return (
    <form action={action} className={styles.form} noValidate>
      <input type="hidden" name="suite" value={suite} />

      <label className={styles.field}>
        <span>E-mail</span>
        <input
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          defaultValue={state.email}
          required
        />
      </label>

      <label className={styles.field}>
        <span>Mot de passe</span>
        <input type="password" name="password" autoComplete="current-password" required />
      </label>

      <p className={styles.error} role="alert" aria-live="polite">
        {state.error}
      </p>

      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
