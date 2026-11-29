import { forwardRef } from "react";
import styles from "./Input.module.css";

const Input = forwardRef(function Input({
  id,
  label,
  error,
  hint,
  className = "",
  ...props
}, ref) {
  return (
    <div className={styles.field}>
      {label && <label className={styles.label} htmlFor={id}>{label}</label>}
      <input
        ref={ref}
        id={id}
        className={`${styles.input} ${error ? styles.invalid : ""} ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {error && <span className={styles.error} id={`${id}-error`}>{error}</span>}
      {!error && hint && <span className={styles.hint} id={`${id}-hint`}>{hint}</span>}
    </div>
  );
});

export default Input;
