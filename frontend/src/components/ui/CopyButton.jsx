import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { copyText } from "../../utils/copy.js";
import { useToast } from "./Toast.jsx";
import Button from "./Button.jsx";

export default function CopyButton({ value, label = "Copy", className = "" }) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleCopy = async () => {
    try {
      await copyText(value);
      setCopied(true);
      showToast("Copied to clipboard", "success");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Could not copy to clipboard", "error");
    }
  };

  return (
    <Button
      className={className}
      variant="secondary"
      size="small"
      aria-label={label}
      onClick={handleCopy}
    >
      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}
