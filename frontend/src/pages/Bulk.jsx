import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useBulkShorten } from "../hooks/use_bulk_shorten.js";
import { BRAND_NAME } from "../config/brand.js";
import { useToast } from "../components/ui/Toast.jsx";
import { copyText } from "../utils/copy.js";
import Button from "../components/ui/Button.jsx";
import CopyButton from "../components/ui/CopyButton.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Input from "../components/ui/Input.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import Table from "../components/ui/Table.jsx";
import { formatNumber } from "../utils/format.js";
import { normalizeUrl } from "../utils/validate.js";
import { useAuth } from "../context/auth_context.jsx";
import { safeHref } from "../utils/safe_href.js";
import styles from "./Bulk.module.css";

export default function Bulk() {
  const { apiKey, setApiKey, clearApiKey } = useAuth();
  const [showApiKey, setShowApiKey] = useState(false);
  const [text, setText] = useState("");
  const [urls, setUrls] = useState([]);
  const [apiKeyError, setApiKeyError] = useState("");
  const [urlsError, setUrlsError] = useState("");
  const [results, setResults] = useState(null);
  const [showLoadingSkeleton, setShowLoadingSkeleton] = useState(false);
  const bulkShorten = useBulkShorten();
  const { showToast } = useToast();

  useEffect(() => {
    document.title = `Bulk shorten | ${BRAND_NAME}`;
    return () => clearApiKey();
  }, [clearApiKey]);
    
  useEffect(() => {
    setShowLoadingSkeleton(false);
    if (!bulkShorten.isPending) return undefined;
    const timer = window.setTimeout(() => setShowLoadingSkeleton(true), 200);
    return () => window.clearTimeout(timer);
  }, [bulkShorten.isPending]);

  const handleTextChange = (value) => {
    const cleanedUrls = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    setText(value);
    setUrls(cleanedUrls);
    setResults(null);
    setUrlsError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setApiKeyError("");
    setUrlsError("");
    setResults(null);

    if (urls.length < 1) {
      setUrlsError("Enter at least one URL.");
      return;
    }
    if (urls.length > 100) {
      setUrlsError("Enter no more than 100 URLs.");
      return;
    }
    if (!apiKey.trim()) {
      setApiKeyError("Enter an API key.");
      return;
    }

    try {
      const batch = await bulkShorten.mutateAsync(urls.map(normalizeUrl), apiKey.trim());
      if (!batch) return;
      setResults(batch);
      showToast(
        `${formatNumber(batch.createdCount)} created · ${formatNumber(batch.failedCount)} failed · ${formatNumber(batch.totalCount)} total`,
        batch.createdCount > 0 ? "success" : "error",
      );
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        setApiKeyError("Invalid or revoked API key");
      } else if (error.status === 429) {
        const retryAfter = error.retryAfter;
        setUrlsError(
          retryAfter
            ? `Rate limit reached, try again in ${retryAfter} seconds`
            : "Rate limit reached, try again shortly",
        );
      } else if (error.status === 400) {
        setUrlsError(error.message);
      } else {
        setUrlsError(error.message || "Could not shorten these URLs.");
      }
    }
  };

  const copyAllSuccessful = async () => {
    try {
      const shortUrls = results.items
        .filter((item) => item.succeeded)
        .map((item) => item.shortUrl);
      await copyText(shortUrls.join("\n"));
      showToast("Successful links copied", "success");
    } catch {
      showToast("Could not copy links to clipboard", "error");
    }
  };

  const successfulCount = results?.createdCount || 0;

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <h1 className="page-title">Shorten in bulk</h1>
        <p>Paste one URL per line. Blank lines are ignored.</p>
        <p>Links created with your key appear in My links.</p>
      </header>

      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.keyControl}>
          <Input
            id="api-key"
            className={`${styles.apiKeyInput} mono`}
            label="API key"
            type={showApiKey ? "text" : "password"}
            autoComplete="off"
            spellCheck={false}
            placeholder="bk_xxxxxxxx_xxxxxxxxxxxxxxxx"
            hint="Keys look like bk_<prefix>_<secret>. Kept in memory only, cleared when you leave this page."
            value={apiKey}
            onChange={(event) => {
              setApiKey(event.target.value);
              setApiKeyError("");
            }}
            error={apiKeyError}
          />
          <button
            className={styles.keyVisibility}
            type="button"
            aria-label={showApiKey ? "Hide API key" : "Show API key"}
            onClick={() => setShowApiKey((visible) => !visible)}
          >
            {showApiKey ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>

        <div className={styles.textareaField}>
          <label htmlFor="bulk-urls">Destination URLs</label>
          <textarea
            id="bulk-urls"
            aria-label="Destination URLs, one per line"
            aria-invalid={Boolean(urlsError)}
            aria-describedby={urlsError ? "urls-count urls-error" : "urls-count"}
            value={text}
            onChange={(event) => handleTextChange(event.target.value)}
            placeholder={"https://example.com/first\nhttps://example.com/second"}
            rows={8}
          />
          <div className={styles.textareaFooter}>
            <span id="urls-count">{formatNumber(urls.length)} / {formatNumber(100)}</span>
            {urlsError && <p className={styles.error} id="urls-error" role="alert">{urlsError}</p>}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={bulkShorten.isPending}
          aria-busy={bulkShorten.isPending}
        >
          Shorten all
        </Button>
      </form>

      {showLoadingSkeleton && <div className={styles.results}><Skeleton rows={4} /></div>}

      {results && (
        <section className={styles.results}>
          <div className={styles.resultsHeading}>
            <div className={styles.summary} role="status">
              <strong>{formatNumber(results.createdCount)} created</strong>
              <span>{formatNumber(results.failedCount)} failed</span>
              <span>{formatNumber(results.totalCount)} total</span>
            </div>
            {successfulCount > 0 && (
              <Button variant="secondary" onClick={copyAllSuccessful}>
                Copy all successful
              </Button>
            )}
          </div>

          {results.items.length === 0 ? (
            <EmptyState title="No results" description="No link results were returned." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th scope="col">Short URL</th>
                  <th scope="col">Destination</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {results.items.map((item) => (
                  <tr key={item.position}>
                    <td className={styles.shortCell}>
                      {item.succeeded ? (
                        <>
                          {(() => {
                            const safeShortUrl = safeHref(item.shortUrl);
                            return safeShortUrl ? (
                              <a className="mono" href={safeShortUrl} target="_blank" rel="noopener noreferrer">
                                {safeShortUrl}
                              </a>
                            ) : <span className="mono">Unavailable</span>;
                          })()}
                          <CopyButton value={item.shortUrl} label={`Copy ${item.shortUrl}`} />
                        </>
                      ) : "—"}
                    </td>
                    <td className={styles.destination} title={item.destination}>{item.destination}</td>
                    <td className={item.succeeded ? styles.success : styles.failure}>
                      {item.succeeded ? "Created" : item.failureMessage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </section>
      )}
    </section>
  );
}
