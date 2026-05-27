"use client";

import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { AnimatePresence, motion } from "framer-motion";
import type { CSSProperties } from "react";
import { useRef, useState } from "react";
import { acceptAttribute } from "@/lib/converter/constants";

type CinematicDropzoneProps = {
  onFiles: (files: File[]) => void;
  errors: string[];
  disabled?: boolean;
};

export function CinematicDropzone({ onFiles, errors, disabled = false }: CinematicDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const acceptFiles = (fileList: FileList | null) => {
    if (!fileList || disabled) {
      return;
    }

    onFiles(Array.from(fileList));
  };

  return (
    <motion.div
      className={["drop-field glass-panel", isDragging ? "drop-field--active" : ""].filter(Boolean).join(" ")}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--drop-x", `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty("--drop-y", `${event.clientY - rect.top}px`);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        acceptFiles(event.dataTransfer.files);
      }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <input
        ref={inputRef}
        className="drop-field__input"
        type="file"
        accept={acceptAttribute}
        multiple
        disabled={disabled}
        onChange={(event) => {
          acceptFiles(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
      />
      <div className="drop-field__liquid" />
      <div className="drop-field__particles">
        {Array.from({ length: 18 }).map((_, index) => (
          <span key={index} style={{ "--i": index } as CSSProperties} />
        ))}
      </div>
      <button
        className="drop-field__button focus-ring"
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <span className="drop-field__glyph">
          <FileUploadOutlinedIcon />
        </span>
        <span className="drop-field__title">Drop into the liquid field</span>
        <span className="drop-field__meta">
          <ImageOutlinedIcon fontSize="small" />
          PNG JPEG WebP
          <PictureAsPdfOutlinedIcon fontSize="small" />
          PDF
        </span>
      </button>
      <AnimatePresence>
        {errors.length > 0 ? (
          <motion.div
            className="drop-field__errors"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            {errors.slice(0, 2).map((error) => (
              <p key={error}>{error}</p>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
