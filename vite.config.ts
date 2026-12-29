import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Basis relatif: build yang sama dapat dilayani dari root domain
  // maupun dari subpath GitHub Pages (https://pengguna.github.io/nama-repo/).
  base: "./",
  server: {
    host: "0.0.0.0",
    port: 5173,
    // Diizinkan untuk preview sandbox (host e2b.app); tanpa ini Vite menolak request.
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    allowedHosts: true,
  },
});
