"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

interface AnimatedCounterProps {
  value: number;
  className?: string;
}

export function AnimatedCounter({
  value,
  className = "",
}: AnimatedCounterProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      return;
    }

    let rafId = 0;
    const duration = 650;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  const shownValue = prefersReduced ? value : display;

  return (
    <span className={className}>{shownValue.toLocaleString("en-US")}</span>
  );
}
