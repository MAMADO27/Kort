import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ROUTES } from "../config/routes.js";
import { BRAND_NAME } from "../config/brand.js";
import { useAuth } from "../context/auth_context.jsx";
import { loginSchema } from "../utils/validate.js";
import { getErrorMessage } from "../utils/format.js";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Input from "../components/ui/Input.jsx";
import styles from "./AuthPage.module.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    resetField,
  } = useForm({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    document.title = `Log in | ${BRAND_NAME}`;
  }, []);

  const submit = async (values) => {
    setServerError("");
    try {
      await login(values);
      navigate(ROUTES.links, { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      resetField("password", { defaultValue: "" });
    }
  };

  return (
    <section className={styles.page}>
      <h1>Welcome back.</h1>
      <p className={styles.intro}>Log in to manage your links and view analytics.</p>
      {serverError && <div className={styles.serverError}><ErrorMessage error={{ message: serverError }} /></div>}
      <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
        <Input
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          {...register("email")}
          error={errors.email?.message}
        />
        <Input
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          {...register("password")}
          error={errors.password?.message}
        />
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <p className={styles.switch}>
        New here? <Link to={ROUTES.register}>Create an account</Link>
      </p>
    </section>
  );
}
