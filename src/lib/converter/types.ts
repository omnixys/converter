export const outputFormats = ["png", "jpeg", "webp", "pdf"] as const;

export type OutputFormat = (typeof outputFormats)[number];

export type SourceKind = "image" | "pdf" | "unsupported";

export type ConversionStatus = "idle" | "queued" | "converting" | "complete" | "error";

export type PdfPageSize = "a4" | "letter" | "auto";

export type SourceFile = {
  id: string;
  file: File;
  name: string;
  size: number;
  mime: string;
  extension: string;
  previewUrl: string;
  kind: SourceKind;
  status: ConversionStatus;
  progress: number;
  error?: string;
};

export type ConversionOutput = {
  id: string;
  sourceId: string;
  name: string;
  format: OutputFormat;
  mime: string;
  blob: Blob;
  url: string;
  size: number;
  width?: number;
  height?: number;
};

export type ConversionOptions = {
  targetFormat: OutputFormat;
  imageQuality: number;
  pdfPageSize: PdfPageSize;
};

export type ConversionProgress = {
  fileId: string;
  progress: number;
  status: ConversionStatus;
  error?: string;
};
