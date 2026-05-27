"use client";

import { create } from "zustand";
import { detectSourceKind, getFileExtension, validateFiles } from "@/lib/converter/engine";
import type {
  ConversionOutput,
  ConversionStatus,
  OutputFormat,
  PdfPageSize,
  SourceFile,
} from "@/lib/converter/types";

type ConverterState = {
  files: SourceFile[];
  outputs: ConversionOutput[];
  targetFormat: OutputFormat;
  imageQuality: number;
  pdfPageSize: PdfPageSize;
  activeFileId?: string;
  validationErrors: string[];
  globalProgress: number;
  isConverting: boolean;
  addFiles: (files: File[]) => void;
  removeFile: (fileId: string) => void;
  clearFiles: () => void;
  setTargetFormat: (format: OutputFormat) => void;
  setImageQuality: (quality: number) => void;
  setPdfPageSize: (pageSize: PdfPageSize) => void;
  setActiveFile: (fileId: string) => void;
  setOutputs: (outputs: ConversionOutput[]) => void;
  clearOutputs: () => void;
  updateFileProgress: (fileId: string, progress: number, status: ConversionStatus, error?: string) => void;
  beginConversion: () => void;
  finishConversion: () => void;
  setValidationErrors: (errors: string[]) => void;
};

export const useConverterStore = create<ConverterState>((set, get) => ({
  files: [],
  outputs: [],
  targetFormat: "webp",
  imageQuality: 0.86,
  pdfPageSize: "auto",
  validationErrors: [],
  globalProgress: 0,
  isConverting: false,
  addFiles: (incomingFiles) => {
    const validationErrors = validateFiles(incomingFiles);
    const acceptedFiles = incomingFiles.filter((file) => validateFiles([file]).length === 0);
    const nextFiles: SourceFile[] = acceptedFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      name: file.name,
      size: file.size,
      mime: file.type,
      extension: getFileExtension(file.name, file.type),
      previewUrl: URL.createObjectURL(file),
      kind: detectSourceKind(file),
      status: "idle",
      progress: 0,
    }));

    set((state) => ({
      files: [...state.files, ...nextFiles],
      validationErrors,
      activeFileId: state.activeFileId ?? nextFiles[0]?.id,
      outputs: [],
      globalProgress: 0,
    }));
  },
  removeFile: (fileId) => {
    const target = get().files.find((file) => file.id === fileId);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }

    const relatedOutputs = get().outputs.filter((output) => output.sourceId === fileId);
    for (const output of relatedOutputs) {
      URL.revokeObjectURL(output.url);
    }

    set((state) => {
      const files = state.files.filter((file) => file.id !== fileId);

      return {
        files,
        outputs: state.outputs.filter((output) => output.sourceId !== fileId),
        activeFileId: state.activeFileId === fileId ? files[0]?.id : state.activeFileId,
      };
    });
  },
  clearFiles: () => {
    for (const file of get().files) {
      URL.revokeObjectURL(file.previewUrl);
    }

    for (const output of get().outputs) {
      URL.revokeObjectURL(output.url);
    }

    set({
      files: [],
      outputs: [],
      activeFileId: undefined,
      validationErrors: [],
      globalProgress: 0,
      isConverting: false,
    });
  },
  setTargetFormat: (targetFormat) => set({ targetFormat, outputs: [], globalProgress: 0 }),
  setImageQuality: (imageQuality) => set({ imageQuality }),
  setPdfPageSize: (pdfPageSize) => set({ pdfPageSize }),
  setActiveFile: (activeFileId) => set({ activeFileId }),
  setOutputs: (outputs) => {
    for (const output of get().outputs) {
      URL.revokeObjectURL(output.url);
    }

    set({ outputs });
  },
  clearOutputs: () => {
    for (const output of get().outputs) {
      URL.revokeObjectURL(output.url);
    }

    set({ outputs: [], globalProgress: 0 });
  },
  updateFileProgress: (fileId, progress, status, error) =>
    set((state) => {
      const files = state.files.map((file) =>
        file.id === fileId
          ? {
              ...file,
              progress,
              status,
              error,
            }
          : file,
      );
      const activeProgress = files.length > 0 ? files.reduce((sum, file) => sum + file.progress, 0) / files.length : 0;

      return {
        files,
        globalProgress: Math.round(activeProgress),
      };
    }),
  beginConversion: () => {
    for (const output of get().outputs) {
      URL.revokeObjectURL(output.url);
    }

    set((state) => ({
      isConverting: true,
      globalProgress: 0,
      outputs: [],
      files: state.files.map((file) => ({
        ...file,
        status: file.kind === "unsupported" ? "error" : "queued",
        progress: file.kind === "unsupported" ? 100 : 0,
        error: file.kind === "unsupported" ? "Unsupported file." : undefined,
      })),
    }));
  },
  finishConversion: () => set({ isConverting: false, globalProgress: 100 }),
  setValidationErrors: (validationErrors) => set({ validationErrors }),
}));
