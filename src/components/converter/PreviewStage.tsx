"use client";

import DownloadDoneOutlinedIcon from "@mui/icons-material/DownloadDoneOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import ImageSearchOutlinedIcon from "@mui/icons-material/ImageSearchOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import { useState } from "react";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { downloadBlob, downloadOutputs } from "@/lib/converter/download";
import { formatBytes } from "@/lib/converter/engine";
import type { ConversionOutput, SourceFile } from "@/lib/converter/types";

type PreviewStageProps = {
  activeFile?: SourceFile;
  activeOutput?: ConversionOutput;
  outputs: ConversionOutput[];
};

export function PreviewStage({ activeFile, activeOutput, outputs }: PreviewStageProps) {
  const [comparison, setComparison] = useState(54);
  const sourceIsImage = activeFile?.kind === "image";
  const sourceIsPdf = activeFile?.kind === "pdf";
  const outputIsImage = activeOutput?.mime.startsWith("image/");
  const outputIsPdf = activeOutput?.mime === "application/pdf";

  return (
    <motion.aside
      className="preview-stage glass-panel"
      initial={{ opacity: 0, x: 36 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
    >
      <div className="preview-stage__header">
        <span>
          <ImageSearchOutlinedIcon fontSize="small" />
          Live Preview
        </span>
        {activeOutput ? <strong>{formatBytes(activeOutput.size)}</strong> : <small>Waiting for files</small>}
      </div>

      <div className="preview-frame">
        {!activeFile ? <PreviewPlaceholder /> : null}

        {sourceIsImage ? (
          <div className="image-comparison">
            {/* Local blob URLs cannot be optimized by next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="image-comparison__before" src={activeFile.previewUrl} alt={activeFile.name} />
            {outputIsImage && activeOutput ? (
              <div
                className="image-comparison__after"
                style={{ width: `${comparison}%`, "--comparison": comparison / 100 } as CSSProperties}
              >
                {/* Local blob URLs cannot be optimized by next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={activeOutput.url} alt={`${activeOutput.name} preview`} />
              </div>
            ) : null}
            {outputIsImage ? (
              <input
                className="image-comparison__slider"
                type="range"
                min={12}
                max={88}
                value={comparison}
                aria-label="Before after comparison"
                onChange={(event) => setComparison(Number(event.currentTarget.value))}
              />
            ) : null}
          </div>
        ) : null}

        {sourceIsPdf ? (
          <div className="pdf-preview">
            <iframe src={activeFile.previewUrl} title={`${activeFile.name} preview`} />
          </div>
        ) : null}

        {outputIsPdf && activeOutput ? (
          <div className="pdf-preview pdf-preview--output">
            <iframe src={activeOutput.url} title={`${activeOutput.name} preview`} />
          </div>
        ) : null}
      </div>

      <div className="preview-stage__footer">
        <div>
          <strong>{activeOutput?.name ?? activeFile?.name ?? "No object selected"}</strong>
          <span>{activeOutput ? "Converted object ready" : activeFile ? "Source object loaded" : "Drop files to begin"}</span>
        </div>
        <div className="preview-stage__actions">
          {activeOutput ? (
            <MagneticButton
              variant="ghost"
              icon={<DownloadOutlinedIcon fontSize="small" />}
              onClick={() => downloadBlob(activeOutput.blob, activeOutput.name)}
            >
              Save
            </MagneticButton>
          ) : null}
          {outputs.length > 1 ? (
            <MagneticButton
              variant="ghost"
              icon={<DownloadDoneOutlinedIcon fontSize="small" />}
              onClick={() => void downloadOutputs(outputs)}
            >
              All
            </MagneticButton>
          ) : null}
        </div>
      </div>
    </motion.aside>
  );
}

function PreviewPlaceholder() {
  return (
    <div className="preview-placeholder">
      <PictureAsPdfOutlinedIcon />
      <div className="preview-placeholder__cards">
        {["PNG", "WebP", "PDF"].map((label, index) => (
          <span key={label} style={{ "--i": index } as CSSProperties}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
