import { Component, type ErrorInfo, type ReactNode } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";

/**
 * Without this, an exception anywhere in the tree unmounts the whole app and
 * leaves a black window with no explanation and no way out — the worst
 * possible failure for a desktop product. A crash should be recoverable and
 * should tell you what happened.
 */
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surfaces in the terminal during dev and in DevTools in a packaged build.
    console.error("Renderer crashed:", error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 bg-void p-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-glow/15">
          <TriangleAlert className="h-5 w-5 text-amber-glow" />
        </span>

        <div>
          <h1 className="font-display text-[1.2rem] font-semibold text-ink">
            Something broke in the interface
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-[0.84rem] leading-relaxed text-muted">
            Your settings and API keys are untouched — this is a display fault,
            not lost data. Reloading usually clears it.
          </p>
        </div>

        <pre className="selectable hairline max-h-32 w-full max-w-lg overflow-auto rounded-lg bg-black/40 p-3 text-left font-mono text-[0.68rem] leading-relaxed text-faint">
          {error.message}
        </pre>

        <button
          onClick={() => window.location.reload()}
          className="flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-ice-500 to-vio-500 px-5 text-[0.84rem] font-semibold text-void transition-all hover:-translate-y-0.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reload
        </button>
      </div>
    );
  }
}
