import styles from "./ClicksChart.module.css";
import { formatDate } from "../../utils/format.js";
import Sparkline from "../ui/Sparkline.jsx";

export default function ClicksChart({ points, label = "Clicks over time" }) {
  const width = 720;
  const height = 180;
  const inset = 16;

  return (
    <div className={styles.chart} role="img" aria-label={label}>
      <Sparkline
        values={points.map((point) => point.clickCount)}
        width={width}
        height={height}
        inset={inset}
        className={styles.sparkline}
        pointClassName={styles.point}
        baselineClassName={styles.baseline}
        strokeWidth={2}
        pointRadius={4}
      />
      <div className={styles.labels}>
        <span>{points[0]?.day ? formatDate(points[0].day) : ""}</span>
        {points.length > 1 && <span>{formatDate(points[points.length - 1].day)}</span>}
      </div>
    </div>
  );
}
