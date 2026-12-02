import { useEffect } from "react";
import { BRAND_NAME } from "../config/brand.js";
import CopyButton from "../components/ui/CopyButton.jsx";
import styles from "./ApiKeys.module.css";

const bulkRequestExample = `POST /api/shorten/bulk
x-api-key: YOUR_API_KEY
Content-Type: application/json

{
  "urls": [
    "https://example.com/a",
    "https://example.com/b"
  ]
}`;

export default function ApiKeys() {
  useEffect(() => {
    document.title = `API | ${BRAND_NAME}`;
  }, []);

  return (
    <section className={styles.page}>
      <header>
        <h1 className="page-title">API</h1>
        <p className={`page-subtitle ${styles.description}`}>
          Use an API key to shorten multiple URLs in a single request.
        </p>
      </header>
      <section className={styles.section}>
        <h2>Authentication</h2>
        <p>
          Send your API key in the <code>x-api-key</code> header. Keys use the format{" "}
          <code>bk_&lt;prefix&gt;_&lt;secret&gt;</code>.
        </p>
      </section>
      <section className={styles.section}>
        <div className={styles.exampleHeading}>
          <h2>Bulk shortening</h2>
          <CopyButton value={bulkRequestExample} label="Copy request example" />
        </div>
        <p>Send a POST request to shorten up to 500 URLs per request.</p>
        <pre className={styles.example}><code>{bulkRequestExample}</code></pre>
        <p>
          The response includes <code>total</code> (URLs submitted), <code>created</code> (successfully shortened),
          <code> failed</code> (unsuccessful), and <code>results</code> (the outcome for each URL).
        </p>
        <p>Requests are rate limited per API key.</p>
      </section>
    </section>
  );
}
