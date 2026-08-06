import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/, not the domain root, so asset
  // URLs need that prefix. Every other host (Netlify, Vercel, Cloudflare, a
  // custom domain) serves from the root and wants the default. The Pages
  // workflow sets SITE_BASE; nothing else has to.
  base: process.env.SITE_BASE || "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  optimizeDeps: {
    // The desktop app lives in ./desktop and has its own build output. Without
    // pinning the scan to this entry, Vite crawls desktop/out and tries to
    // resolve that bundle's dependencies against this project's node_modules.
    entries: ["index.html"],
  },
  server: {
    // Pinned so the site and the desktop app (5175) never swap ports —
    // Vite's default hunt-for-a-free-port makes bookmarks unreliable.
    port: 5174,
    strictPort: true,
    watch: {
      ignored: ["**/desktop/**", "**/dist/**"],
    },
  },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // three + r3f dominate the bundle; keeping them separate lets the
        // page shell paint before the 3D chunk finishes downloading.
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/]node_modules[\\/](three|@react-three)[\\/]/.test(id)) return "three";
          if (/[\\/]node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/.test(id))
            return "motion";
        },
      },
    },
  },
});
