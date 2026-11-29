import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { BACKEND_PUBLIC_URL } from "../../config/env.js";
import { copyText } from "../../utils/copy.js";
import { useToast } from "../ui/Toast.jsx";
import Card from "../ui/Card.jsx";
import styles from "./LinkPreviewCard.module.css";

const demoCode = "aB3xK9";

export default function LinkPreviewCard() {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const shortUrl = `${BACKEND_PUBLIC_URL || "your-domain"}/${demoCode}`;

  const handleCopy = async () => {
    try {
      await copyText(shortUrl);
      setCopied(true);
      showToast("Copied to clipboard", "success");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Could not copy to clipboard", "error");
    }
  };

  return (
    <Card className={styles.card} as="div">
      <div className={styles.urlRow}>
        <span className={`${styles.shortUrl} mono`} title={shortUrl}>{shortUrl}</span>
        <button
          type="button"
          className={styles.copyButton}
          aria-label="Copy sample short link"
          onClick={handleCopy}
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        </button>
      </div>
      <div className={styles.status}>
        <span className={styles.activeDot} aria-hidden="true" />
        <span>Active</span>
      </div>
    </Card>
  );
}
