/*
DESIGN PLAN
Palette: ink #17212B, signal blue #2674FF, paper #F4F7FA, rule #D7E0E8, teal #168C8C, white #FFFFFF.
Type: Geist Sans for interface text paired with Geist Mono for literal URLs, codes, and metrics.
Layout: left-aligned technical workbench. A narrow top rail establishes routing context; the main
shortening action sits in a wide column beside a compact session ledger. Analytics keeps the same
rail and uses dense, unframed data panels rather than repeated product cards.
The visual check: no marketing hero, no gradient decoration, no generic cream/neon treatment.
*/
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { LinkRecord, shortenUrl } from "@/lib/api";

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [links, setLinks] = useState<LinkRecord[]>([]);
  const [result, setResult] = useState<LinkRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(""); setCopied(false);
    try {
      new URL(url);
    } catch {
      setError("Enter a complete URL, including https://"); return;
    }
    setLoading(true);
    try {
      const created = await shortenUrl(url, alias);
      setResult(created); setLinks((current) => [created, ...current].slice(0, 5));
      setUrl(""); setAlias("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to shorten this URL.");
    } finally { setLoading(false); }
  }

  async function copyResult(value: string) {
    await navigator.clipboard.writeText(value); setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="brand"><span className="brand-mark">R/</span> relay</Link>
        <nav><Link href="/">Shorten</Link><span className="nav-divider">/</span><span className="muted">Session</span></nav>
      </header>
      <div className="workspace-grid">
        <section className="primary-panel">
          <div className="section-kicker"><span className="status-dot" /> ROUTE BUILDER</div>
          <h1>Shorten a destination.</h1>
          <p className="lede">Create a compact route to any URL. Links stay in this session until the server is connected.</p>
          <form onSubmit={handleSubmit} className="shorten-form">
            <label htmlFor="url">Destination URL</label>
            <input id="url" type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/a-long-path" autoComplete="url" />
            <div className="form-row">
              <div className="alias-field"><label htmlFor="alias">Custom alias <span>(optional)</span></label><div className="alias-input"><span>relay.sh/</span><input id="alias" value={alias} onChange={(event) => setAlias(event.target.value.replace(/[^a-zA-Z0-9-_]/g, ""))} placeholder="your-code" /></div></div>
              <button type="submit" disabled={loading || !url}>{loading ? "Routing..." : "Shorten URL"}</button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
          </form>
          {result && <div className="result-block" aria-live="polite"><div><span className="result-label">NEW ROUTE</span><Link href={`/analytics/${result.code}`} className="result-url">{result.shortUrl}</Link></div><button className="copy-button" onClick={() => copyResult(result.shortUrl)}>{copied ? "Copied" : "Copy"}</button></div>}
        </section>
        <aside className="ledger-panel"><div className="panel-heading"><h2>Session ledger</h2><span>{links.length.toString().padStart(2, "0")}</span></div>{links.length === 0 ? <div className="empty-state"><span>--</span><p>Your shortened routes will<br />appear here.</p></div> : <ul className="link-list">{links.map((link) => <li key={link.createdAt}><Link href={`/analytics/${link.code}`} className="ledger-code">{link.code}</Link><span className="ledger-source">{new URL(link.url).hostname}</span><button aria-label={`Copy ${link.shortUrl}`} onClick={() => copyResult(link.shortUrl)} className="tiny-copy">Copy</button></li>)}</ul>}<div className="ledger-footer">LOCAL STATE <span>NO AUTH</span></div></aside>
      </div>
      <footer><span>RELAY / URL ROUTING UTILITY</span><span>API STATUS <i className="status-dot" /> MOCK LAYER</span></footer>
    </main>
  );
}
