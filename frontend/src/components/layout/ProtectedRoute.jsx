import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/auth_context.jsx";
import { ROUTES } from "../../config/routes.js";
import Skeleton from "../ui/Skeleton.jsx";
import styles from "./ProtectedRoute.module.css";

export default function ProtectedRoute() {
  const { checkingSession, isAuthenticated } = useAuth();

  if (checkingSession) {
    return (
      <div className={styles.loading}>
        <Skeleton rows={5} />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to={ROUTES.login} replace />;
  return <Outlet />;
}
