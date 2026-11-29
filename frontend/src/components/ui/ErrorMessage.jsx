import styles from "./ErrorMessage.module.css";
import { getErrorMessage } from "../../utils/format.js";

export default function ErrorMessage({ error, onRetry, compact = false }) {
  return (
    <div className={`${styles.error} ${compact ? styles.compact : ""}`} role="alert">
      <p>{getErrorMessage(error)}</p>
      {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}
