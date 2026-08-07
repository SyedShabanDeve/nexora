import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  // Capacitor loads the app from the filesystem, not a web server, so every
  // asset URL has to be relative. An absolute "/assets/..." resolves to the
  // device root and 404s inside the WebView.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Agent metadata and the voice list are shared with the desktop app
      // rather than copied. They are plain data with no Node imports, and
      // one definition is how the two stay in agreement about who Vera is.
      "@shared": fileURLToPath(new URL("../desktop/src/shared", import.meta.url)),
    },
  },
  server: {
    // 5173 is reserved for the user; the site is on 5174 and the desktop
    // app on 5175, so mobile takes the next one.
    port: 5176,
    strictPort: true,
  },
  build: {
    target: "es2022",
    // Android WebViews on older devices choke on very large single chunks,
    // and the app is small enough that this should never trip.
    chunkSizeWarningLimit: 700,
  },
});
