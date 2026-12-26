import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Requests to /api are forwarded to Django, so no CORS setup is needed in dev.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "https://crm-ai-powered-1687-ten.vercel.app/",
      "/media": "https://crm-ai-powered-1687-ten.vercel.app/",
    },
  },
});
