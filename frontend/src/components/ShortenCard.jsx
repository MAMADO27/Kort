import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "react-router-dom";
import { BACKEND_PUBLIC_URL } from "../config/env.js";
import { ROUTES } from "../config/routes.js";
import { normalizeUrl, shortenSchema } from "../utils/validate.js";
import { getErrorMessage } from "../utils/format.js";
import Button from "./ui/Button.jsx";
import Card from "./ui/Card.jsx";
import CopyButton from "./ui/CopyButton.jsx";
import Input from "./ui/Input.jsx";
import Skeleton from "./ui/Skeleton.jsx";
import styles from "./ShortenCard.module.css";
import { safeHref } from "../utils/safe_href.js";

const aliasPattern = /^[a-zA-Z0-9_-]{3,30}$/;

export default function ShortenCard({ onShorten, pending }) {
  const [destination, setDestination] = useState("");
  const [urlError, setUrlError] = useState("");
  const [alias, setAlias] = useState("");
  const [aliasError, setAliasError] = useState("");
  const [showAlias, setShowAlias] = useState(false);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showLoadingSkeleton, setShowLoadingSkeleton] = useState(false);
  const idempotencyKey = useRef(null);
  const busy = pending || submitting;

  useEffect(() => {
    setShowLoadingSkeleton(false);
    if (!busy) return undefined;
    const timer = window.setTimeout(() => setShowLoadingSkeleton(true), 200);
    return () => window.clearTimeout(timer);
  }, [busy]);

  const submit = async (event) => {
    event.preventDefault();
    if (pending || submitting) return;
    setUrlError("");
    setAliasError("");

    const parsedUrl = shortenSchema.safeParse({ destination: normalizeUrl(destination) });
    if (!parsedUrl.success) {
      setUrlError(parsedUrl.error.issues[0]?.message || "Enter a valid http(s) URL.");
      return;
    }

    const requestedAlias = showAlias ? alias.trim() : "";
    if (requestedAlias && !aliasPattern.test(requestedAlias)) {
      setAliasError("Use 3–30 letters, numbers, hyphens, or underscores.");
      return;
    }

    setSubmitting(true);
    try {
      if (!idempotencyKey.current) idempotencyKey.current = globalThis.crypto.randomUUID();
      const created = await onShorten(
        parsedUrl.data.destination,
        requestedAlias || undefined,
        idempotencyKey.current,
      );
      setResult(created);
      idempotencyKey.current = null;
      setDestination("");
      setAlias("");
      setShowAlias(false);
    } catch (error) {
      if (error.message === "Alias already taken") {
        setAliasError(error.message);
      } else {
        setUrlError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const shortDomain = BACKEND_PUBLIC_URL ? `${BACKEND_PUBLIC_URL}/` : "your-domain/";

  return (
    <Card className={styles.card} as="div">
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.urlRow}>
          <Input
            id="destination"
            className={styles.urlInput}
            label="Long URL"
            type="url"
            placeholder="https://example.com/your-long-link"
            autoComplete="url"
            value={destination}
            onChange={(event) => {
              setDestination(event.target.value);
              setUrlError("");
            }}
            error={urlError}
          />
          <Button
            type="submit"
            variant="primary"
            className={styles.primaryButton}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? "Shortening…" : "Shorten"}
          </Button>
        </div>

        <button
          className={styles.aliasToggle}
          type="button"
          aria-expanded={showAlias}
          aria-controls="custom-alias-field"
          onClick={() => {
            setShowAlias((open) => !open);
            setAliasError("");
          }}
        >
          <span>Custom alias (optional)</span>
          {showAlias ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        {showAlias && (
          <div className={styles.aliasField} id="custom-alias-field">
            <label htmlFor="custom-alias">Custom alias (optional)</label>
            <div className={`${styles.aliasInput} ${aliasError ? styles.invalidAlias : ""}`}>
              <span className="mono">{shortDomain}</span>
              <input
                id="custom-alias"
                className="mono"
                value={alias}
                onChange={(event) => {
                  setAlias(event.target.value);
                  setAliasError("");
                }}
                aria-invalid={Boolean(aliasError)}
                aria-describedby={aliasError ? "custom-alias-error" : "custom-alias-help"}
                autoComplete="off"
              />
            </div>
            {aliasError ? (
              <span className={styles.fieldError} id="custom-alias-error" role="alert">{aliasError}</span>
            ) : (
              <span className={styles.fieldHint} id="custom-alias-help">
                3–30 letters, numbers, hyphens, or underscores.
              </span>
            )}
          </div>
        )}

        <div className={styles.resultSlot} aria-live="polite">
          {showLoadingSkeleton ? (
            <Skeleton rows={2} />
          ) : result && (
            <div className={styles.result}>
              {(() => {
                const safeShortUrl = safeHref(result.shortUrl);
                return safeShortUrl ? (
                  <a className={`${styles.shortUrl} mono`} href={safeShortUrl} target="_blank" rel="noopener noreferrer" title={safeShortUrl}>
                    {safeShortUrl}
                  </a>
                ) : (
                  <span className={`${styles.shortUrl} mono`}>Unavailable</span>
                );
              })()}
              <CopyButton value={result.shortUrl} label="Copy short link" />
              <Link to={ROUTES.linkDetails(result.code)} className={styles.analyticsLink}>
                View analytics
              </Link>
            </div>
          )}
        </div>
      </form>
    </Card>
  );
}
