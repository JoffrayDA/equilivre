import { AppHeader } from "@/components/layout/AppHeader";
import { Suspense } from "react";
import { BottomNav, BottomNavLinks } from "@/components/layout/BottomNav";
import styles from "./layout.module.css";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className={styles.page}>
        <AppHeader />
        <main>{children}</main>
      </div>
      <Suspense fallback={<BottomNavLinks />}>
        <BottomNav />
      </Suspense>
    </>
  );
}
