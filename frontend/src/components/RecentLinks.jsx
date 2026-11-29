import { Link } from "react-router-dom";
import { ROUTES } from "../config/routes.js";
import Button from "./ui/Button.jsx";
import CopyButton from "./ui/CopyButton.jsx";
import EmptyState from "./ui/EmptyState.jsx";
import ErrorMessage from "./ui/ErrorMessage.jsx";
import Skeleton from "./ui/Skeleton.jsx";
import styles from "./RecentLinks.module.css";

export default function RecentLinks({ links, loading, error, onRetry }) {
  return (
    <section className={styles.section}>
      <h2>Recent links</h2>
      {loading ? (
        <Skeleton rows={3} />
      ) : error ? (
        <ErrorMessage error={error} onRetry={onRetry} />
      ) : links.length === 0 ? (
        <EmptyState title="No links yet. Shorten one above." description="" />
      ) : (
        <div className={styles.list}>
          {links.map((link) => (
            <div className={styles.row} key={link.code}>
              <div className={styles.details}>
                <Link
                  className={`${styles.shortUrl} mono`}
                  to={ROUTES.linkDetails(link.code)}
                  title={link.shortUrl}
                >
                  {link.shortUrl}
                </Link>
                <span className={styles.destination} title={link.destination}>{link.destination}</span>
              </div>
              <CopyButton value={link.shortUrl} label={`Copy ${link.shortUrl}`} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
