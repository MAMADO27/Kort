import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ROUTES } from "../config/routes.js";
import { BRAND_NAME } from "../config/brand.js";
import { useAuth } from "../context/auth_context.jsx";
import { registerSchema } from "../utils/validate.js";
import { getErrorMessage } from "../utils/format.js";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Input from "../components/ui/Input.jsx";
import styles from "./AuthPage.module.css";

export default function Register() {
  const { register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    resetField,
  } = useForm({ resolver: zodResolver(registerSchema) });

  useEffect(() => {
    document.title = `Create account | ${BRAND_NAME}`;
  }, []);

  const submit = async (values) => {
    setServerError("");
    try {
      await createAccount(values);
      navigate(ROUTES.links, { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      resetField("password", { defaultValue: "" });
    }
  };

  return (
    <section className={styles.page}>
      <h1>Create your account.</h1>
      <p className={styles.intro}>Keep your links organized and see how they perform.</p>
      {serverError && <div className={styles.serverError}><ErrorMessage error={{ message: serverError }} /></div>}
      <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
        <Input
          id="name"
          label="Name"
          type="text"
          autoComplete="name"
          {...register("name")}
          error={errors.name?.message}
        />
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
          autoComplete="new-password"
          hint="Use 8–128 characters."
          {...register("password")}
          error={errors.password?.message}
        />
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className={styles.switch}>
        Already have an account? <Link to={ROUTES.login}>Log in</Link>
      </p>
    </section>
  );
}
