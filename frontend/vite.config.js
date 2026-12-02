
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiProxy = {
  "/api": {
    target: "http://localhost:3000",
    changeOrigin: true,
  },
};

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-Frame-Options": "DENY",
};

const previewCsp = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
};

export default defineConfig({
  plugins: [react()],

  esbuild: {
    drop: ["console", "debugger"],
  },

  server: {
    proxy: apiProxy,
    headers: securityHeaders,
  },

  preview: {
    proxy: apiProxy,
    headers: { ...securityHeaders, ...previewCsp },
  },

  build: {
    sourcemap: false,
    assetsInlineLimit: 0,
  },
});
