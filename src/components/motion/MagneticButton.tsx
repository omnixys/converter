"use client";

import type { HTMLMotionProps, MotionStyle } from "framer-motion";
import type { ReactNode } from "react";
import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

type MagneticButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  children: ReactNode;
  icon?: ReactNode;
  variant?: "primary" | "ghost";
};

export function MagneticButton({ children, icon, variant = "primary", className, ...props }: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 180, damping: 18, mass: 0.25 });
  const springY = useSpring(y, { stiffness: 180, damping: 18, mass: 0.25 });
  const sheenX = useTransform(springX, [-26, 26], ["20%", "80%"]);

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      className={["magnetic-button", `magnetic-button--${variant}`, className].filter(Boolean).join(" ")}
      style={{ x: springX, y: springY, "--sheen-x": sheenX } as unknown as MotionStyle}
      onPointerMove={(event) => {
        const rect = buttonRef.current?.getBoundingClientRect();
        if (!rect) {
          return;
        }

        x.set((event.clientX - rect.left - rect.width / 2) * 0.28);
        y.set((event.clientY - rect.top - rect.height / 2) * 0.28);
        props.onPointerMove?.(event);
      }}
      onPointerLeave={(event) => {
        x.set(0);
        y.set(0);
        props.onPointerLeave?.(event);
      }}
      whileTap={{ scale: 0.96 }}
      {...props}
    >
      <span className="magnetic-button__glow" />
      {icon ? <span className="magnetic-button__icon">{icon}</span> : null}
      <span className="magnetic-button__label">{children}</span>
    </motion.button>
  );
}
