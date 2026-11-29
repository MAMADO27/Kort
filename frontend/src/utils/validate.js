import { z } from "zod";

const emailSchema = z.string()
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.string().max(254, "Email is too long.")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."));
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128, "Password is too long.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128, "Password is too long."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100, "Name must be 100 characters or fewer."),
  email: emailSchema,
  password: passwordSchema,
});

export function normalizeUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return /^[a-zA-Z][a-zA-Z\d+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
}

export const shortenSchema = z.object({
  destination: z.string().trim().min(1, "Enter a destination URL.")
    .max(2048, "URL must be 2048 characters or fewer.")
    .url("Enter a valid http(s) URL.")
    .refine((value) => {
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    }, "URL must start with http:// or https://"),
});

export const customAliasSchema = z.string()
  .regex(/^[a-zA-Z0-9_-]{3,30}$/, "Use 3–30 letters, numbers, hyphens, or underscores.");

export const bulkSchema = z.string().trim().min(1, "Enter at least one URL.")
  .refine((value) => value.split(/\r?\n/).filter((line) => line.trim()).length <= 100, "Enter no more than 100 URLs.");
