"use client";

import AutoAwesomeMotionIcon from "@mui/icons-material/AutoAwesomeMotion";
import BoltIcon from "@mui/icons-material/Bolt";
import DownloadIcon from "@mui/icons-material/Download";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { CinematicDropzone } from "@/components/converter/CinematicDropzone";
import { ConversionControls } from "@/components/converter/ConversionControls";
import { ConversionProgress } from "@/components/converter/ConversionProgress";
import { FileCard } from "@/components/converter/FileCard";
import { PreviewStage } from "@/components/converter/PreviewStage";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { formatLabels } from "@/lib/converter/constants";
import { convertBatch } from "@/lib/converter/engine";
import { downloadOutputs } from "@/lib/converter/download";
import type { ConversionOptions } from "@/lib/converter/types";
import { usePointerCss } from "@/lib/hooks/usePointerCss";
import { useConverterStore } from "@/lib/store/converterStore";

const conversionSchema = z.object({
  targetFormat: z.enum(["png", "jpeg", "webp", "pdf"]),
  imageQuality: z.number().min(0.3).max(1),
  pdfPageSize: z.enum(["auto", "a4", "letter"]),
});

export type ConversionFormValues = z.infer<typeof conversionSchema>;

export function ConverterExperience() {
  usePointerCss();

  const {
    files,
    outputs,
    targetFormat,
    imageQuality,
    pdfPageSize,
    activeFileId,
    validationErrors,
    globalProgress,
    isConverting,
    addFiles,
    removeFile,
    clearFiles,
    setActiveFile,
    setTargetFormat,
    setImageQuality,
    setPdfPageSize,
    setOutputs,
    beginConversion,
    finishConversion,
    updateFileProgress,
  } = useConverterStore();
  const { scrollYProgress } = useScroll();
  const heroLift = useTransform(scrollYProgress, [0, 0.32], [0, -96]);
  const deckLift = useTransform(scrollYProgress, [0, 0.45], [48, -40]);

  const form = useForm<ConversionFormValues>({
    resolver: zodResolver(conversionSchema),
    defaultValues: {
      targetFormat,
      imageQuality,
      pdfPageSize,
    },
    mode: "onChange",
  });

  const watchedTarget = useWatch({ control: form.control, name: "targetFormat" });
  const watchedQuality = useWatch({ control: form.control, name: "imageQuality" });
  const watchedPdfSize = useWatch({ control: form.control, name: "pdfPageSize" });

  useEffect(() => {
    setTargetFormat(watchedTarget);
  }, [setTargetFormat, watchedTarget]);

  useEffect(() => {
    setImageQuality(watchedQuality);
  }, [setImageQuality, watchedQuality]);

  useEffect(() => {
    setPdfPageSize(watchedPdfSize);
  }, [setPdfPageSize, watchedPdfSize]);

  const activeFile = useMemo(
    () => files.find((file) => file.id === activeFileId) ?? files[0],
    [activeFileId, files],
  );
  const activeOutput = useMemo(() => {
    if (!activeFile) {
      return outputs[0];
    }

    return outputs.find((output) => output.sourceId === activeFile.id) ?? outputs[0];
  }, [activeFile, outputs]);
  const hasConvertibleFiles = files.some((file) => file.kind === "image");
  const canConvert = files.length > 0 && hasConvertibleFiles && !isConverting;

  const conversionMutation = useMutation({
    mutationFn: async (values: ConversionOptions) => {
      beginConversion();
      return convertBatch(files, values, ({ fileId, progress, status, error }) => {
        updateFileProgress(fileId, progress, status, error);
      });
    },
    onSuccess: (nextOutputs) => {
      setOutputs(nextOutputs);
    },
    onSettled: () => {
      finishConversion();
    },
  });

  const handleConvert = form.handleSubmit((values) => {
    if (!canConvert) {
      return;
    }

    conversionMutation.mutate(values);
  });

  return (
    <>
      <section className="hero-experience section-band" aria-label="Cinematic converter">
        <motion.div className="hero-copy" style={{ y: heroLift }}>
          <span className="eyebrow">
            <AutoAwesomeMotionIcon fontSize="small" />
            Local cinematic conversion
          </span>
          <h1>Lumora Convert</h1>
          <p>
            Transform PNG, JPEG, WebP, and PDF into polished exports through a liquid, private,
            browser-native workflow.
          </p>
        </motion.div>

        <motion.div className="converter-stage section-inner" style={{ y: deckLift }}>
          <div className="converter-stage__left">
            <CinematicDropzone onFiles={addFiles} errors={validationErrors} disabled={isConverting} />
            <form className="conversion-form" onSubmit={handleConvert}>
              <ConversionControls control={form.control} targetFormat={watchedTarget} disabled={isConverting} />
              <div className="conversion-actions">
                <MagneticButton
                  type="submit"
                  icon={<BoltIcon fontSize="small" />}
                  disabled={!canConvert}
                  aria-disabled={!canConvert}
                >
                  Convert to {formatLabels[watchedTarget]}
                </MagneticButton>
                <MagneticButton
                  variant="ghost"
                  icon={<DownloadIcon fontSize="small" />}
                  disabled={outputs.length === 0}
                  onClick={() => void downloadOutputs(outputs)}
                >
                  Download
                </MagneticButton>
                <button className="icon-action focus-ring" type="button" onClick={clearFiles} disabled={isConverting}>
                  <RestartAltIcon fontSize="small" />
                  <span>Reset</span>
                </button>
              </div>
            </form>
            <ConversionProgress
              progress={globalProgress}
              isConverting={isConverting}
              isComplete={outputs.length > 0 && !isConverting}
            />
          </div>

          <div className="converter-stage__right">
            <PreviewStage activeFile={activeFile} activeOutput={activeOutput} outputs={outputs} />
          </div>
        </motion.div>
      </section>

      <section className="file-orbit section-band" aria-label="Uploaded files">
        <div className="section-inner">
          <div className="file-orbit__header">
            <h2>Batch field</h2>
            <p>{files.length === 0 ? "Drop a sequence to wake the conversion field." : `${files.length} file objects in motion.`}</p>
          </div>
          <div className="file-grid">
            {files.length === 0
              ? ["PNG", "WebP", "JPEG", "PDF"].map((label, index) => (
                  <div className="ghost-file-card glass-panel" key={label}>
                    <span>{label}</span>
                    <i style={{ animationDelay: `${index * 0.22}s` }} />
                  </div>
                ))
              : files.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    output={outputs.find((output) => output.sourceId === file.id)}
                    active={file.id === activeFile?.id}
                    onSelect={() => setActiveFile(file.id)}
                    onRemove={() => removeFile(file.id)}
                  />
                ))}
          </div>
        </div>
      </section>
    </>
  );
}
