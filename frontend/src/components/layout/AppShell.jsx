import { Outlet } from "react-router-dom";
import TopNav from "./TopNav.jsx";
import SnowLayer from "./SnowLayer.jsx";
import styles from "./AppShell.module.css";

export default function AppShell() {
  return (
    <>
      <SnowLayer />
      <div className={styles.shell}>
        <TopNav />
        <main className={styles.main}>
          <Outlet />
        </main>
        <footer className={styles.footer}>
          <span>© Bitly clone · <a href="https://github.com/MAMADO27/bitly-clone" target="_blank" rel="noopener noreferrer">GitHub</a></span>
        </footer>
      </div>
    </>
  );
}
