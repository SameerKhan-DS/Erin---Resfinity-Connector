import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Needed so Vite doesn't reject requests forwarded through an ngrok
    // tunnel (their Host header won't match localhost).
    allowedHosts: true,
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
