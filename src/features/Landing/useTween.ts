import { useEffect, useRef, useState } from "react";

/** Eases a number towards `target` (cubic ease-out, 800ms) whenever it changes. */
export function useTween(target: number, ms = 800) {
  const [value, setValue] = useState(0);
  const last = useRef(0);

  useEffect(() => {
    const from = last.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / ms));
      const v = from + (target - from) * (1 - Math.pow(1 - p, 3));
      last.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);

  return value;
}
