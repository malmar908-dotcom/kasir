import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
  "/api": "https://kasir-production-bedc6222.up.railway.app",
    },
  },
});
