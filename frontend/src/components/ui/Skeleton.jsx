import styles from "./Skeleton.module.css";

export default function Skeleton({ rows = 3, className = "" }) {
  return (
    <div className={`${styles.group} ${className}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <span className={styles.line} key={index} />
      ))}
    </div>
  );
}
