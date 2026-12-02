import { Link } from "react-router-dom";
import { useEffect } from "react";
import { ROUTES } from "../config/routes.js";
import { BRAND_NAME } from "../config/brand.js";
import EmptyState from "../components/ui/EmptyState.jsx";
import Button from "../components/ui/Button.jsx";

export default function NotFound() {
  useEffect(() => {
    document.title = `Page not found | ${BRAND_NAME}`;
  }, []);
  return (
    <div className="page-narrow">
      <h1 className="page-title">This page does not exist.</h1>
      <p className="page-subtitle">Check the address or return to the URL shortener.</p>
      <EmptyState
        title="The link may have moved"
        description="The address may be outdated."
        action={<Button as={Link} to={ROUTES.home} variant="primary">Go to home</Button>}
      />
    </div>
  );
}
