import type { OutputFormat } from "@/lib/converter/types";

export const acceptedMimeTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export const acceptAttribute = acceptedMimeTypes.join(",");

export const formatLabels: Record<OutputFormat, string> = {
  png: "PNG",
  jpeg: "JPEG",
  webp: "WebP",
  pdf: "PDF",
};

export const formatMimeTypes: Record<OutputFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
};

export const maxFileSizeMb = 50;

export const maxFileSizeBytes = maxFileSizeMb * 1024 * 1024;

export const formatDescriptions: Record<OutputFormat, string> = {
  png: "Lossless transparency",
  jpeg: "Compact photo export",
  webp: "Modern web delivery",
  pdf: "Polished document bundle",
};
