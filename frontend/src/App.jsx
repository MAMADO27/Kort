import { Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell.jsx";
import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Links from "./pages/Links.jsx";
import LinkDetails from "./pages/LinkDetails.jsx";
import Bulk from "./pages/Bulk.jsx";
import ApiKeys from "./pages/ApiKeys.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="bulk" element={<Bulk />} />
        <Route element={<ProtectedRoute />}>
          <Route path="links" element={<Links />} />
          <Route path="links/:code" element={<LinkDetails />} />
          <Route path="keys" element={<ApiKeys />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
