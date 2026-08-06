import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LazyMotion, domAnimation } from "motion/react";
import App from "./App";
import "./styles/globals.css";

/**
 * Every animated element on this page uses `m.*` rather than `motion.*`.
 * The full `motion` component drags in layout projection and drag support
 * that nothing here uses; `domAnimation` ships only animations, exit and
 * gestures — roughly half the runtime.
 */
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={domAnimation}>
      <App />
    </LazyMotion>
  </StrictMode>,
);
