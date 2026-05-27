import type {
  ConversionOptions,
  ConversionOutput,
  ConversionProgress,
  OutputFormat,
  PdfPageSize,
  SourceFile,
  SourceKind,
} from "@/lib/converter/types";
import { formatMimeTypes, maxFileSizeBytes } from "@/lib/converter/constants";

type ImageDimensions = {
  width: number;
  height: number;
};

type ProgressHandler = (progress: ConversionProgress) => void;

const imageMimeTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export function detectSourceKind(file: File): SourceKind {
  if (imageMimeTypes.has(file.type)) {
    return "image";
  }

  if (file.type === "application/pdf") {
    return "pdf";
  }

  return "unsupported";
}

export function getFileExtension(fileName: string, mime: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (extension) {
    return extension === "jpg" ? "jpeg" : extension;
  }

  if (mime === "image/png") {
    return "png";
  }

  if (mime === "image/jpeg") {
    return "jpeg";
  }

  if (mime === "image/webp") {
    return "webp";
  }

  if (mime === "application/pdf") {
    return "pdf";
  }

  return "file";
}

export function validateFiles(files: File[]): string[] {
  const errors: string[] = [];

  for (const file of files) {
    const kind = detectSourceKind(file);

    if (kind === "unsupported") {
      errors.push(`${file.name} is not a supported PNG, JPEG, WebP, or PDF file.`);
    }

    if (file.size > maxFileSizeBytes) {
      errors.push(`${file.name} is larger than 50 MB.`);
    }
  }

  return errors;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;

  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

export async function convertBatch(
  files: SourceFile[],
  options: ConversionOptions,
  onProgress: ProgressHandler,
): Promise<ConversionOutput[]> {
  if (options.targetFormat === "pdf") {
    return convertImagesToPdf(files, options.imageQuality, options.pdfPageSize, onProgress);
  }

  const outputs: ConversionOutput[] = [];
  const convertibleFiles = files.filter((source) => source.kind === "image");

  for (const [index, source] of convertibleFiles.entries()) {
    onProgress({ fileId: source.id, progress: 8, status: "converting" });

    try {
      const output = await convertImage(source, options.targetFormat, options.imageQuality);
      outputs.push(output);
      onProgress({ fileId: source.id, progress: 100, status: "complete" });
    } catch (error) {
      onProgress({
        fileId: source.id,
        progress: 100,
        status: "error",
        error: error instanceof Error ? error.message : "Conversion failed.",
      });
    }

    await cinematicDelay(180 + index * 42);
  }

  for (const source of files.filter((file) => file.kind === "pdf")) {
    onProgress({
      fileId: source.id,
      progress: 100,
      status: "error",
      error: "PDF to image export is optional in V1 and is not enabled.",
    });
  }

  return outputs;
}

async function convertImage(
  source: SourceFile,
  targetFormat: Exclude<OutputFormat, "pdf">,
  quality: number,
): Promise<ConversionOutput> {
  const bitmap = await createBitmap(source.file);
  const { canvas, context } = createCanvas(bitmap.width, bitmap.height);

  if (targetFormat === "jpeg") {
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  context.drawImage(bitmap, 0, 0);
  closeBitmap(bitmap);

  const mime = formatMimeTypes[targetFormat];
  const blob = await canvasToBlob(canvas, mime, quality);

  if (!blob.type.includes(targetFormat === "jpeg" ? "jpeg" : targetFormat)) {
    throw new Error(`${targetFormat.toUpperCase()} export is not supported by this browser.`);
  }

  const name = replaceExtension(source.name, targetFormat === "jpeg" ? "jpg" : targetFormat);

  return {
    id: crypto.randomUUID(),
    sourceId: source.id,
    name,
    format: targetFormat,
    mime,
    blob,
    url: URL.createObjectURL(blob),
    size: blob.size,
    width: canvas.width,
    height: canvas.height,
  };
}

async function convertImagesToPdf(
  files: SourceFile[],
  imageQuality: number,
  pageSize: PdfPageSize,
  onProgress: ProgressHandler,
): Promise<ConversionOutput[]> {
  const imageFiles = files.filter((source) => source.kind === "image");

  for (const source of files) {
    if (source.kind !== "image") {
      onProgress({
        fileId: source.id,
        progress: 100,
        status: "error",
        error: "Only images can be bundled into PDF in V1.",
      });
    }
  }

  if (imageFiles.length === 0) {
    return [];
  }

  const { jsPDF } = await import("jspdf");
  const firstDimensions = await getImageDimensions(imageFiles[0].file);
  const documentFormat = resolvePdfFormat(pageSize, firstDimensions);
  const pdf = new jsPDF({
    unit: "pt",
    format: documentFormat,
    orientation: firstDimensions.width > firstDimensions.height ? "landscape" : "portrait",
    compress: true,
  });

  for (const [index, source] of imageFiles.entries()) {
    onProgress({ fileId: source.id, progress: 12, status: "converting" });

    const bitmap = await createBitmap(source.file);
    const { canvas, context } = createCanvas(bitmap.width, bitmap.height);
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0);
    closeBitmap(bitmap);

    if (index > 0) {
      const orientation = canvas.width > canvas.height ? "landscape" : "portrait";
      pdf.addPage(resolvePdfFormat(pageSize, { width: canvas.width, height: canvas.height }), orientation);
    }

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const fit = fitWithin(canvas.width, canvas.height, pageWidth, pageHeight);
    const dataUrl = canvas.toDataURL("image/jpeg", clampQuality(imageQuality));

    pdf.addImage(dataUrl, "JPEG", fit.x, fit.y, fit.width, fit.height, undefined, "FAST");
    onProgress({ fileId: source.id, progress: 100, status: "complete" });

    await cinematicDelay(160 + index * 38);
  }

  const blob = pdf.output("blob");
  const name = imageFiles.length === 1 ? replaceExtension(imageFiles[0].name, "pdf") : "converted-sequence.pdf";

  return [
    {
      id: crypto.randomUUID(),
      sourceId: imageFiles[0].id,
      name,
      format: "pdf",
      mime: "application/pdf",
      blob,
      url: URL.createObjectURL(blob),
      size: blob.size,
    },
  ];
}

async function createBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    return createImageBitmap(file);
  }

  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image could not be decoded."));
    };

    image.src = url;
  });
}

function closeBitmap(bitmap: ImageBitmap | HTMLImageElement) {
  if ("close" in bitmap) {
    bitmap.close();
  }
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", {
    alpha: true,
    colorSpace: "srgb",
    willReadFrequently: false,
  });

  if (!context) {
    throw new Error("Canvas rendering context is not available.");
  }

  return { canvas, context };
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The browser could not create the converted file."));
          return;
        }

        resolve(blob);
      },
      mime,
      clampQuality(quality),
    );
  });
}

async function getImageDimensions(file: File): Promise<ImageDimensions> {
  const bitmap = await createBitmap(file);
  const dimensions = {
    width: bitmap.width,
    height: bitmap.height,
  };
  closeBitmap(bitmap);
  return dimensions;
}

function fitWithin(width: number, height: number, maxWidth: number, maxHeight: number) {
  const ratio = Math.min(maxWidth / width, maxHeight / height);
  const scaledWidth = width * ratio;
  const scaledHeight = height * ratio;

  return {
    width: scaledWidth,
    height: scaledHeight,
    x: (maxWidth - scaledWidth) / 2,
    y: (maxHeight - scaledHeight) / 2,
  };
}

function replaceExtension(fileName: string, extension: string): string {
  const base = fileName.replace(/\.[^/.]+$/, "");
  return `${base}.${extension}`;
}

function resolvePdfFormat(pageSize: PdfPageSize, dimensions: ImageDimensions): [number, number] | "a4" | "letter" {
  if (pageSize === "a4" || pageSize === "letter") {
    return pageSize;
  }

  const maxDimension = 1440;
  const scale = Math.min(1, maxDimension / Math.max(dimensions.width, dimensions.height));

  return [dimensions.width * scale, dimensions.height * scale];
}

function clampQuality(quality: number): number {
  return Math.min(1, Math.max(0.3, quality));
}

function cinematicDelay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
