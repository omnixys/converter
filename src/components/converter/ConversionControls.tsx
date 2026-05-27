"use client";

import { Controller, type Control } from "react-hook-form";
import {
  FormControl,
  MenuItem,
  Select,
  Slider,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
} from "@mui/material";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import HighQualityOutlinedIcon from "@mui/icons-material/HighQualityOutlined";
import type { ConversionFormValues } from "@/components/converter/ConverterExperience";
import { formatDescriptions, formatLabels } from "@/lib/converter/constants";
import type { OutputFormat } from "@/lib/converter/types";

type ConversionControlsProps = {
  control: Control<ConversionFormValues>;
  targetFormat: OutputFormat;
  disabled?: boolean;
};

const targetFormats: OutputFormat[] = ["webp", "jpeg", "png", "pdf"];

export function ConversionControls({ control, targetFormat, disabled = false }: ConversionControlsProps) {
  return (
    <div className="control-deck glass-panel">
      <div className="control-deck__header">
        <span>
          <AutoFixHighOutlinedIcon fontSize="small" />
          Output
        </span>
        <small>{formatDescriptions[targetFormat]}</small>
      </div>
      <Controller
        name="targetFormat"
        control={control}
        render={({ field }) => (
          <ToggleButtonGroup
            exclusive
            value={field.value}
            disabled={disabled}
            onChange={(_, value: OutputFormat | null) => {
              if (value) {
                field.onChange(value);
              }
            }}
            className="format-toggle"
            aria-label="Target format"
          >
            {targetFormats.map((format) => (
              <ToggleButton key={format} value={format} aria-label={formatLabels[format]}>
                {formatLabels[format]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        )}
      />
      <div className="fine-controls">
        <label className="fine-control">
          <span>
            <HighQualityOutlinedIcon fontSize="small" />
            Quality
          </span>
          <Controller
            name="imageQuality"
            control={control}
            render={({ field }) => (
              <Slider
                value={Math.round(field.value * 100)}
                disabled={disabled || targetFormat === "png"}
                min={30}
                max={100}
                step={1}
                onChange={(_, value) => field.onChange((Array.isArray(value) ? value[0] : value) / 100)}
                aria-label="Image quality"
              />
            )}
          />
        </label>
        <label className="fine-control fine-control--select">
          <span>
            <ArticleOutlinedIcon fontSize="small" />
            PDF Page
          </span>
          <Controller
            name="pdfPageSize"
            control={control}
            render={({ field }) => (
              <FormControl size="small" disabled={disabled || targetFormat !== "pdf"}>
                <Tooltip title="Auto keeps each image's aspect ratio.">
                  <Select {...field} className="page-size-select" aria-label="PDF page size">
                    <MenuItem value="auto">Auto</MenuItem>
                    <MenuItem value="a4">A4</MenuItem>
                    <MenuItem value="letter">Letter</MenuItem>
                  </Select>
                </Tooltip>
              </FormControl>
            )}
          />
        </label>
      </div>
    </div>
  );
}
