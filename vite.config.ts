import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { mockAuth } from "./mock/mock-auth";

export default defineConfig({
  // `mockAuth` is dev-only — it answers the auth endpoints so sign-in works
  // without a backend. Remove it (and this import) once a real API is wired up.
  plugins: [react(), mockAuth()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    host: "127.0.0.1",
    // Proxy the backend API so the browser can call it same-origin (no CORS).
    // Point VITE_API_PROXY_TARGET at your API host (defaults to :5003).
    proxy: {
      "/api": {
        target: process.env.VITE_API_PROXY_TARGET ?? "http://localhost:5003",
        changeOrigin: true,
      },
    },
  },
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("lucide-react")) return "icons";
          if (
            id.includes("@radix-ui") ||
            id.includes("react-router") ||
            id.includes("scheduler") ||
            /[\\/]react-dom[\\/]/.test(id) ||
            /[\\/]react[\\/]/.test(id)
          ) {
            return "react-vendor";
          }
        },
      },
    },
  },
});
