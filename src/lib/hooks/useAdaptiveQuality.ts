"use client";

import { useEffect, useState } from "react";

export type RenderQuality = "high" | "balanced" | "mobile";

export type AdaptiveQuality = {
  dpr: [number, number];
  label: RenderQuality;
  particleCount: number;
  geometrySegments: number;
  bloom: number;
  enableDepth: boolean;
};

type NavigatorWithMemory = Navigator & {
  deviceMemory?: number;
};

const balancedQuality: AdaptiveQuality = {
  dpr: [1, 1.75],
  label: "balanced",
  particleCount: 760,
  geometrySegments: 96,
  bloom: 0.72,
  enableDepth: true,
};

export function useAdaptiveQuality(): AdaptiveQuality {
  const [quality, setQuality] = useState<AdaptiveQuality>(balancedQuality);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setQuality(resolveAdaptiveQuality());
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return quality;
}

function resolveAdaptiveQuality(): AdaptiveQuality {
  const nav = navigator as NavigatorWithMemory;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smallViewport = window.innerWidth < 760;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  const dpr = window.devicePixelRatio || 1;

  if (reducedMotion || coarsePointer || smallViewport || cores <= 4 || memory <= 4) {
    return {
      dpr: [1, Math.min(1.35, dpr)],
      label: "mobile",
      particleCount: 300,
      geometrySegments: 48,
      bloom: 0.44,
      enableDepth: false,
    };
  }

  if (cores >= 8 && memory >= 8 && dpr <= 2) {
    return {
      dpr: [1, 2],
      label: "high",
      particleCount: 1200,
      geometrySegments: 128,
      bloom: 0.92,
      enableDepth: true,
    };
  }

  return balancedQuality;
}
