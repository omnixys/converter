import type { ConversionOutput } from "@/lib/converter/types";

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

export async function downloadOutputs(outputs: ConversionOutput[]) {
  if (outputs.length === 0) {
    return;
  }

  if (outputs.length === 1) {
    downloadBlob(outputs[0].blob, outputs[0].name);
    return;
  }

  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();

  for (const output of outputs) {
    zip.file(output.name, output.blob);
  }

  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  downloadBlob(blob, "converted-files.zip");
}
