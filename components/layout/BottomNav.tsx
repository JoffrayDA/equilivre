"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isNavActive } from "@/lib/navigation";
import { NavIcon } from "./NavIcon";
import styles from "./BottomNav.module.css";

/** Barre du bas avec l'onglet actif (lit l'URL : à placer dans un <Suspense>). */
export function BottomNav() {
  return <BottomNavLinks pathname={usePathname()} />;
}

/** Même barre ; sans `pathname`, aucun onglet n'est mis en avant (affichage d'attente). */
export function BottomNavLinks({ pathname }: { pathname?: string }) {
  return (
    <nav className={styles.nav} aria-label="Navigation principale">
      <ul className={styles.list}>
        {NAV_ITEMS.map((item) => {
          const active = pathname ? isNavActive(item.href, pathname) : false;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={styles.link}
                aria-current={active ? "page" : undefined}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
