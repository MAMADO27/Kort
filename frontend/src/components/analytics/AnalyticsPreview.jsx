import Card from "../ui/Card.jsx";
import ClicksChart from "./ClicksChart.jsx";
import AnalyticsRows from "./AnalyticsRows.jsx";
import { formatNumber } from "../../utils/format.js";
import styles from "./AnalyticsPreview.module.css";

const sampleAnalytics = {
  clickTotal: 1248,
  dailyCounts: [
    { day: "2026-11-12", clickCount: 68 },
    { day: "2026-11-13", clickCount: 92 },
    { day: "2026-11-14", clickCount: 81 },
    { day: "2026-11-15", clickCount: 136 },
    { day: "2026-11-16", clickCount: 118 },
    { day: "2026-11-17", clickCount: 174 },
    { day: "2026-11-18", clickCount: 151 },
  ],
  countryCounts: [
    { label: "United States", clickCount: 482 },
    { label: "United Kingdom", clickCount: 226 },
    { label: "Germany", clickCount: 174 },
  ],
  deviceCounts: [
    { label: "Desktop", clickCount: 708 },
    { label: "Mobile", clickCount: 449 },
    { label: "Tablet", clickCount: 91 },
  ],
};

export default function AnalyticsPreview() {
  return (
    <section className={styles.section} aria-labelledby="what-you-get-title">
      <div className={styles.heading}>
        <h2 id="what-you-get-title">What you get</h2>
        <span>Sample data</span>
      </div>
      <Card className={styles.panel}>
        <div className={styles.metric}>
          <span>Total clicks</span>
          <strong>{formatNumber(sampleAnalytics.clickTotal)}</strong>
        </div>
        <div className={styles.chartSection}>
          <h3>Clicks over time</h3>
          <ClicksChart points={sampleAnalytics.dailyCounts} />
        </div>
        <div className={styles.rows}>
          <AnalyticsRows title="Top countries" rows={sampleAnalytics.countryCounts} />
          <AnalyticsRows title="Devices" rows={sampleAnalytics.deviceCounts} />
        </div>
      </Card>
    </section>
  );
}
