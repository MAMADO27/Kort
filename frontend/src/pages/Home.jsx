import { useEffect } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Database, ShieldCheck } from "lucide-react";
import { ROUTES } from "../config/routes.js";
import { BRAND_NAME } from "../config/brand.js";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/auth_context.jsx";
import { useBrowserLinks } from "../hooks/use_browser_links.js";
import { useLinks, linksQueryKey } from "../hooks/use_links.js";
import { useShorten } from "../hooks/use_shorten.js";
import { useToast } from "../components/ui/Toast.jsx";
import AnalyticsPreview from "../components/analytics/AnalyticsPreview.jsx";
import LinkPreviewCard from "../components/home/LinkPreviewCard.jsx";
import StatsPreviewCard from "../components/home/StatsPreviewCard.jsx";
import RecentLinks from "../components/RecentLinks.jsx";
import ShortenCard from "../components/ShortenCard.jsx";
import styles from "./Home.module.css";

const homeFeatures = [
  { label: "Cached redirects", Icon: Database },
  { label: "Rate limited", Icon: ShieldCheck },
  { label: "Click analytics", Icon: BarChart3 },
];

export default function Home() {
  const { isAuthenticated, checkingSession } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const shorten = useShorten();
  const recentLinks = useLinks(isAuthenticated && !checkingSession);
  const browserLinks = useBrowserLinks();

  useEffect(() => {
    document.title = `Shorten a link | ${BRAND_NAME}`;
  }, []);

  const createShortLink = async (destination, alias, idempotencyKey) => {
    const created = await shorten.mutateAsync({ destination, alias, idempotencyKey });
    if (isAuthenticated) {
      await queryClient.invalidateQueries({ queryKey: linksQueryKey });
    } else if (!browserLinks.addLink(created)) {
      showToast("Link created, but it could not be saved in this browser.", "error");
    }
    showToast("Short link created", "success");
    return created;
  };

  const links = isAuthenticated
    ? (recentLinks.data || []).slice(0, 5)
    : browserLinks.links;
  const recentLinksLoading = checkingSession || (isAuthenticated && recentLinks.isPending);

  return (
    <>
      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <div className={styles.intro}>
              <h1>Short links with real analytics.</h1>
              <p>Paste a URL. Share the short link. See every click.</p>
            </div>

            <ShortenCard onShorten={createShortLink} pending={shorten.isPending} />

            <ul className={styles.features} aria-label="Link features">
              {homeFeatures.map(({ label, Icon }) => (
                <li key={label}>
                  <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <Link to={ROUTES.bulk} className={styles.bulkLink}>
              Need many links? Use bulk
            </Link>
          </div>

          <aside className={styles.preview} aria-label="Short link preview">
            <div className={styles.previewCluster}>
              <LinkPreviewCard />
              <StatsPreviewCard />
            </div>
            <p className={styles.sampleCaption}>Sample data</p>
          </aside>
        </section>

        <RecentLinks
          links={links}
          loading={recentLinksLoading}
          error={isAuthenticated && !checkingSession ? recentLinks.error : null}
          onRetry={() => recentLinks.refetch()}
        />

        <AnalyticsPreview />
      </div>
    </>
  );
}
