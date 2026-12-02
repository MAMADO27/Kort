import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "../config/routes.js";
import { BRAND_NAME } from "../config/brand.js";
import { useAnalytics } from "../hooks/use_analytics.js";
import { getPublicShortUrl } from "../api/url_api.js";
import { formatDate, formatNumber } from "../utils/format.js";
import CopyButton from "../components/ui/CopyButton.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Illustration from "../components/ui/Illustration.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import styles from "./LinkDetails.module.css";

function ClicksChart({ points }) {
  if (points.length === 0) {
    return (
      <EmptyState
        title="No clicks recorded yet"
        description="Daily activity will appear here after someone visits your link."
      />
    );
  }

  const width = 800;
  const height = 220;
  const inset = 18;
  const max = Math.max(...points.map((point) => point.clickCount), 1);
  const coordinates = points.map((point, index) => {
    const x = inset + (points.length === 1 ? 0 : (index / (points.length - 1)) * (width - inset * 2));
    const y = height - inset - (point.clickCount / max) * (height - inset * 2);
    return `${x},${y}`;
  });

  return (
    <div className={styles.chart} role="img" aria-label="Daily clicks over time">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <line x1={inset} y1={height - inset} x2={width - inset} y2={height - inset} />
        {points.length === 1 ? (
          <circle cx={coordinates[0].split(",")[0]} cy={coordinates[0].split(",")[1]} r="4" />
        ) : (
          <polyline points={coordinates.join(" ")} />
        )}
      </svg>
      <div className={styles.chartLabels}>
        <span>{formatDate(points[0].day)}</span>
        {points.length > 1 && <span>{formatDate(points[points.length - 1].day)}</span>}
      </div>
    </div>
  );
}

function Breakdown({ title, items }) {
  return (
    <section className={styles.breakdown}>
      <h2>{title}</h2>
      {items.length === 0 ? (
        <p className={styles.noData}>No data available yet.</p>
      ) : (
        <ul>
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`}>
              <span>{item.label}</span>
              <span className="mono">{formatNumber(item.clickCount)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function LinkDetails() {
  const { code = "" } = useParams();
  const analytics = useAnalytics(code);

  useEffect(() => {
    document.title = `Analytics for ${code} | ${BRAND_NAME}`;
  }, [code]);

  return (
    <section className={styles.page}>
      <Link to={ROUTES.links} className={styles.back}>← All links</Link>
      <header className={styles.heading}>
        <div>
          <h1>{code}</h1>
          <p className="page-subtitle">Click activity and audience insights for this short link.</p>
        </div>
      </header>

      {analytics.isPending ? (
        <div className={styles.loading}><Skeleton rows={5} /></div>
      ) : analytics.isError ? (
        <ErrorMessage error={analytics.error} onRetry={() => analytics.refetch()} />
      ) : analytics.data.clickTotal === 0 ? (
        <EmptyState
          title="No clicks yet. Share your link to start tracking."
          illustration={<Illustration name="analytics" />}
          action={
            <CopyButton
              value={getPublicShortUrl(code)}
              label={`Copy ${getPublicShortUrl(code)}`}
            />
          }
        />
      ) : (
        <>
          <p>Click counts update a few seconds after each visit</p>
          <section className={styles.metric}>
            <span className={styles.metricLabel}>Total clicks</span>
            <strong>{formatNumber(analytics.data.clickTotal)}</strong>
          </section>
          <section className={styles.chartSection}>
            <div className={styles.sectionHeading}>
              <h2>Clicks over time</h2>
              <span>Last 30 days</span>
            </div>
            <ClicksChart points={analytics.data.dailyCounts} />
          </section>
          <div className={styles.breakdowns}>
            <Breakdown title="Countries" items={analytics.data.countryCounts} />
            <Breakdown title="Devices" items={analytics.data.deviceCounts} />
            <Breakdown title="Browsers" items={analytics.data.browserCounts} />
          </div>
        </>
      )}
    </section>
  );
}
