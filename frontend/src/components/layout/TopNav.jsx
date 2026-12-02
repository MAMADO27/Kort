import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BRAND_NAME } from "../../config/brand.js";
import { ROUTES } from "../../config/routes.js";
import { useAuth } from "../../context/auth_context.jsx";
import { useToast } from "../ui/Toast.jsx";
import Button from "../ui/Button.jsx";
import Logo from "../ui/Logo.jsx";
import styles from "./TopNav.module.css";

const publicLinks = [
  { to: ROUTES.home, label: "Shorten", end: true },
  { to: ROUTES.bulk, label: "Bulk" },
];

const privateLinks = [
  { to: ROUTES.links, label: "Links" },
  { to: ROUTES.apiKeys, label: "API" },
];

export default function TopNav() {
  const { isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      showToast("You have been signed out", "success");
      navigate(ROUTES.home);
    } catch (error) {
      showToast(error.message || "Could not sign out", "error");
    }
    setMenuOpen(false);
  };

  const links = isAuthenticated ? [...publicLinks, ...privateLinks] : publicLinks;

  return (
    <header className={styles.header}>
      <Link to={ROUTES.home} className={styles.brand} onClick={() => setMenuOpen(false)}>
        <Logo />
        <span>{BRAND_NAME.toLowerCase()}</span>
      </Link>
      <button
        className={styles.menuButton}
        type="button"
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav className={`${styles.navigation} ${menuOpen ? styles.open : ""}`} aria-label="Main navigation">
        <div className={styles.links}>
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ""}`}
            >
              {label}
            </NavLink>
          ))}
        </div>
        {isAuthenticated ? (
          <Button className={styles.authAction} variant="ghost" size="small" onClick={handleLogout}>
            Sign out
          </Button>
        ) : (
          <div className={styles.authLinks}>
            <NavLink to={ROUTES.login} onClick={() => setMenuOpen(false)} className={styles.navLink}>
              Log in
            </NavLink>
            <Button
              as={Link}
              to={ROUTES.register}
              onClick={() => setMenuOpen(false)}
              variant="secondary"
              size="small"
            >
              Create account
            </Button>
          </div>
        )}
      </nav>
    </header>
  );
}
