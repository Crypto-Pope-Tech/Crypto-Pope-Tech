import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      strategies: "generateSW",
      registerType: "autoUpdate",
      injectRegister: null,
      filename: "sw.js",
      manifest: false,
      devOptions: { enabled: false },
      workbox: {
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,png,ico,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: ({ request, sameOrigin, url }) => request.mode === "navigate" && sameOrigin && !url.pathname.startsWith("/~oauth"),
            handler: "NetworkFirst",
            options: { cacheName: "cryptopope-pages", networkTimeoutSeconds: 4 },
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /\/assets\/.*\.[a-f0-9]+\.(js|css)$/.test(url.pathname),
            handler: "CacheFirst",
            options: { cacheName: "cryptopope-assets" },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
