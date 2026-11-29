import { formatNumber } from "../../utils/format.js";
import styles from "./AnalyticsRows.module.css";

export default function AnalyticsRows({ title, rows }) {
  return (
    <section className={styles.section}>
      <h3>{title}</h3>
      <ul>
        {rows.map((row) => (
          <li key={row.label}>
            <span>{row.label}</span>
            <span className="mono">{formatNumber(row.clickCount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
