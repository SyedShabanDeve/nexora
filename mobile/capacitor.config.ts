import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ai.nexora.mobile",
  appName: "Nexora",
  webDir: "dist",

  android: {
    // The app is dark by default and draws its own background; letting the
    // WebView paint white first causes a flash on every cold start.
    backgroundColor: "#05060a",
    // Model replies stream in over HTTPS. Cleartext is enabled only so a
    // user can point the app at an Ollama instance on their own LAN, which
    // has no certificate — see the Ollama note in the setup screen.
    allowMixedContent: true,
  },

  plugins: {
    Keyboard: {
      // Resize the WebView rather than sliding it, so the composer stays
      // pinned above the keyboard instead of being pushed off screen.
      resize: "body" as never,
    },
  },
};

export default config;
