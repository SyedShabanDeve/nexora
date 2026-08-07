import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Capacitor } from "@capacitor/core";
import App from "./App";
import "./styles/globals.css";

/**
 * Paint under the status bar so the app fills the screen; `pad-top` in CSS
 * keeps the header clear of the clock. Wrapped because these plugins throw
 * on the web, where `npm run dev` runs.
 */
if (Capacitor.isNativePlatform()) {
  void StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
