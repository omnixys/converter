"use client";

import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import GraphicEqIcon from "@mui/icons-material/GraphicEq";
import { AnimatePresence, motion } from "framer-motion";
import type { CSSProperties } from "react";

type ConversionProgressProps = {
  progress: number;
  isConverting: boolean;
  isComplete: boolean;
};

export function ConversionProgress({ progress, isConverting, isComplete }: ConversionProgressProps) {
  const visible = isConverting || isComplete || progress > 0;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="conversion-progress glass-panel"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
        >
          <div className="conversion-progress__header">
            <span>
              {isComplete ? <CheckCircleOutlineOutlinedIcon fontSize="small" /> : <GraphicEqIcon fontSize="small" />}
              {isComplete ? "Reveal complete" : "Fluid conversion"}
            </span>
            <strong>{Math.round(progress)}%</strong>
          </div>
          <div className="wave-track" aria-hidden="true">
            <motion.span
              className="wave-track__fill"
              animate={{ width: `${Math.max(4, progress)}%` }}
              transition={{ type: "spring", stiffness: 130, damping: 24 }}
            />
            <motion.i
              className="wave-track__orb"
              animate={{ left: `${Math.max(4, progress)}%` }}
              transition={{ type: "spring", stiffness: 130, damping: 24 }}
            />
            {Array.from({ length: 9 }).map((_, index) => (
              <b key={index} style={{ "--i": index } as CSSProperties} />
            ))}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
