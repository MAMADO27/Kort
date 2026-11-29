import { useEffect } from "react";
import EmptyState from "../components/ui/EmptyState.jsx";
import styles from "./ApiKeys.module.css";

export default function ApiKeys() {
  useEffect(() => {
    document.title = "API keys | Bitly";
  }, []);

  return (
    <section className={styles.page}>
      <header>
        <h1 className="page-title">API keys</h1>
        <p className={`page-subtitle ${styles.description}`}>
          API key management is not available in the dashboard yet.
        </p>
      </header>
      <EmptyState
        title="Keys are managed by the backend"
        description="For now, API keys are created with the backend scripts. Keys use the format:"
      />
      <p className={`${styles.keyFormat} mono`} aria-label="API key format">
        bk_&lt;prefix&gt;_&lt;secret&gt;
      </p>
    </section>
  );
}
