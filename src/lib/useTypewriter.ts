import { useEffect, useState } from "react";

/**
 * Types `text` out one character at a time. `active` gates it so a panel
 * scrolled out of view isn't burning timers.
 */
export function useTypewriter(text: string, speed = 22, active = true) {
  const [out, setOut] = useState("");

  useEffect(() => {
    if (!active) {
      setOut(text);
      return;
    }
    setOut("");
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) window.clearInterval(id);
    }, speed);
    return () => window.clearInterval(id);
  }, [text, speed, active]);

  return { out, done: out.length >= text.length };
}
