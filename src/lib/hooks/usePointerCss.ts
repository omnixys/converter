"use client";

import { useEffect } from "react";

export function usePointerCss() {
  useEffect(() => {
    const root = document.documentElement;

    const update = (event: PointerEvent) => {
      const x = event.clientX / window.innerWidth;
      const y = event.clientY / window.innerHeight;
      root.style.setProperty("--pointer-x", x.toFixed(4));
      root.style.setProperty("--pointer-y", y.toFixed(4));
      root.style.setProperty("--pointer-px", `${event.clientX}px`);
      root.style.setProperty("--pointer-py", `${event.clientY}px`);
    };

    window.addEventListener("pointermove", update, { passive: true });

    return () => {
      window.removeEventListener("pointermove", update);
    };
  }, []);
}
