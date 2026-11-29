import styles from "./EmptyState.module.css";

export default function EmptyState({ title, description, action, illustration }) {
  return (
    <section className={styles.empty}>
      {illustration}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </section>
  );
}
