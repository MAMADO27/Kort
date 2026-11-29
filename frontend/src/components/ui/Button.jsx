import styles from "./Button.module.css";

export default function Button({
  variant = "secondary",
  size = "default",
  type = "button",
  as: Component = "button",
  className = "",
  children,
  ...props
}) {
  const classes = [
    styles.button,
    styles[variant],
    size === "small" ? styles.small : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Component
      className={classes}
      {...(Component === "button" ? { type } : {})}
      {...props}
    >
      {children}
    </Component>
  );
}
