import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LazyMotion, domAnimation } from "motion/react";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./styles/globals.css";

function MissingBridge() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-void p-8 text-center">
      <div>
        <h1 className="font-display text-[1.2rem] font-semibold text-ink">
          Nexora desktop bridge is not available
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[0.84rem] leading-relaxed text-muted">
          Open Nexora through the desktop app. The renderer URL by itself cannot
          talk to the Electron main process.
        </p>
      </div>
      <code className="hairline rounded-lg bg-black/40 px-3 py-2 font-mono text-[0.72rem] text-faint">
        cd desktop && npm run dev
      </code>
    </div>
  );
}

const bridge = window.nexora;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <LazyMotion features={domAnimation}>
        {bridge ? <App /> : <MissingBridge />}
      </LazyMotion>
    </ErrorBoundary>
  </StrictMode>,
);
