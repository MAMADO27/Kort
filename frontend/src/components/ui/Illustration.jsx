import analyticsEmpty from "../../assets/illustrations/analytics-empty.svg";
import linkEmpty from "../../assets/illustrations/link-empty.svg";
import styles from "./Illustration.module.css";

const illustrations = {
  analytics: analyticsEmpty,
  link: linkEmpty,
};

export default function Illustration({ name }) {
  const source = illustrations[name];
  if (!source) throw new Error(`Unknown illustration: ${name}`);

  return <img className={styles.illustration} src={source} alt="" aria-hidden="true" />;
}
