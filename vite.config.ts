import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ mode }) => {
  // VITE_SITE_URL is the approved public address. Until it's set, previews use their own URL.
  const env = loadEnv(mode, process.cwd(), "");
  const host = env.VERCEL_BRANCH_URL || env.VERCEL_URL;
  const siteUrl = (env.VITE_SITE_URL || (host ? `https://${host}` : "")).replace(/\/$/, "");
  return {
    plugins: [
      react(), tailwindcss(), tsconfigPaths(),
      { name: "site-url", transformIndexHtml: (html: string) => html.replaceAll("__SITE_URL__", siteUrl) },
    ],
  };
});
