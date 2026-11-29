import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import Button from "./Button.jsx";
import styles from "./Modal.module.css";

export default function Modal({ open, title, onClose, children, actions }) {
  const dialogRef = useRef(null);
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return undefined;
    }
    if (!rendered) return undefined;

    setClosing(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  useEffect(() => {
    if (!open || closing) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, closing, onClose]);

  if (!rendered) return null;

  return (
    <div className={`${styles.backdrop} ${closing ? styles.backdropClosing : ""}`} onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        ref={dialogRef}
        className={`${styles.dialog} ${closing ? styles.dialogClosing : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
      >
        <header className={styles.header}>
          <h2 id="modal-title">{title}</h2>
          <Button variant="ghost" size="small" aria-label="Close dialog" onClick={onClose}>
            <X size={17} aria-hidden="true" />
          </Button>
        </header>
        <div className={styles.body}>{children}</div>
        {actions && <footer className={styles.actions}>{actions}</footer>}
      </section>
    </div>
  );
}
