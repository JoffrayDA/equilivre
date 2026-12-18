import { AppHeader } from "@/components/layout/AppHeader";
import { BottomNav } from "@/components/layout/BottomNav";
import styles from "./layout.module.css";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className={styles.page}>
        <AppHeader />
        <main>{children}</main>
      </div>
      <BottomNav />
    </>
  );
}
