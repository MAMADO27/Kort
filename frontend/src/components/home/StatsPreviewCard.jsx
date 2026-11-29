import Card from "../ui/Card.jsx";
import Sparkline from "../ui/Sparkline.jsx";
import { formatNumber } from "../../utils/format.js";
import styles from "./StatsPreviewCard.module.css";

const sampleClicks = [28, 35, 31, 48, 42, 57, 53, 72, 67, 91];

export default function StatsPreviewCard() {
  return (
    <Card className={styles.card} as="div">
      <span className={styles.label}>Total clicks</span>
      <strong className={styles.total}>{formatNumber(7428)}</strong>
      <span className={styles.change}>+12% this week</span>
      <Sparkline
        className={styles.sparkline}
        values={sampleClicks}
        width={224}
        height={42}
        inset={3}
      />
    </Card>
  );
}
