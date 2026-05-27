"use client";

import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import ErrorOutlineOutlinedIcon from "@mui/icons-material/ErrorOutlineOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { IconButton, Tooltip } from "@mui/material";
import { motion } from "framer-motion";
import { downloadBlob } from "@/lib/converter/download";
import { formatBytes } from "@/lib/converter/engine";
import type { ConversionOutput, SourceFile } from "@/lib/converter/types";

type FileCardProps = {
  file: SourceFile;
  output?: ConversionOutput;
  active: boolean;
  onSelect: () => void;
  onRemove: () => void;
};

export function FileCard({ file, output, active, onSelect, onRemove }: FileCardProps) {
  const statusIcon = getStatusIcon(file.status);

  return (
    <motion.article
      layout
      className={["file-card glass-panel", active ? "file-card--active" : ""].filter(Boolean).join(" ")}
      onClick={onSelect}
      tabIndex={0}
      role="button"
      aria-label={`Select ${file.name}`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      initial={{ opacity: 0, y: 24, rotateX: -8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      exit={{ opacity: 0, y: 24 }}
      whileHover={{ y: -8, rotateX: 2, rotateY: -2 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="file-card__preview">
        {file.kind === "image" ? (
          // Local blob URLs cannot be optimized by next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.previewUrl} alt="" />
        ) : file.kind === "pdf" ? (
          <PictureAsPdfOutlinedIcon />
        ) : (
          <InsertDriveFileOutlinedIcon />
        )}
        <span className="file-card__format">{file.extension.toUpperCase()}</span>
      </div>
      <div className="file-card__body">
        <h3>{file.name}</h3>
        <p>
          {formatBytes(file.size)}
          {output ? ` -> ${formatBytes(output.size)}` : ""}
        </p>
        <div className="file-card__status">
          {statusIcon}
          <span>{file.error ?? file.status}</span>
        </div>
      </div>
      <div className="file-card__actions" onClick={(event) => event.stopPropagation()}>
        {output ? (
          <Tooltip title="Download converted file">
            <IconButton
              size="small"
              className="focus-ring"
              onClick={() => downloadBlob(output.blob, output.name)}
              aria-label={`Download ${output.name}`}
            >
              <DownloadOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : null}
        <Tooltip title="Remove file">
          <IconButton size="small" className="focus-ring" onClick={onRemove} aria-label={`Remove ${file.name}`}>
              <DeleteOutlineOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </div>
      <span className="file-card__progress" style={{ width: `${file.progress}%` }} />
    </motion.article>
  );
}

function getStatusIcon(status: SourceFile["status"]) {
  if (status === "complete") {
    return <CheckCircleOutlineOutlinedIcon fontSize="small" />;
  }

  if (status === "error") {
    return <ErrorOutlineOutlinedIcon fontSize="small" />;
  }

  if (status === "converting" || status === "queued") {
    return <ImageOutlinedIcon fontSize="small" />;
  }

  return <InsertDriveFileOutlinedIcon fontSize="small" />;
}
