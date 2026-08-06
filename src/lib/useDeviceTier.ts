import { useEffect, useState } from "react";

export type Tier = "none" | "low" | "high";

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

/**
 * Decides how much the browser should be asked to render.
 *
 *  none — reduced motion, no WebGL, or Data Saver on: skip 3D entirely
 *  low  — phones and low-core/low-memory machines: fewer particles, lower DPR
 *  high — everything else
 *
 * Resolved after mount so the first paint never blocks on it.
 */
export function useDeviceTier(): Tier {
  const [tier, setTier] = useState<Tier>("high");

  useEffect(() => {
    const nav = navigator as NavigatorWithHints;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTier("none");
      return;
    }
    if (nav.connection?.saveData) {
      setTier("none");
      return;
    }

    // Probing for a context is the only reliable WebGL check; discard it
    // immediately so we don't hold a second context open.
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) {
      setTier("none");
      return;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();

    const cores = nav.hardwareConcurrency ?? 8;
    const memory = nav.deviceMemory ?? 8;
    const narrow = window.matchMedia("(max-width: 767px)").matches;

    setTier(cores <= 4 || memory <= 4 || narrow ? "low" : "high");
  }, []);

  return tier;
}
