import { seDeconnecter } from "@/lib/auth/actions";
import styles from "./LogoutButton.module.css";

export function LogoutButton() {
  return (
    <form action={seDeconnecter}>
      <button type="submit" className={styles.button}>
        Se déconnecter
      </button>
    </form>
  );
}
