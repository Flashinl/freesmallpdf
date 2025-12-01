"use client";

import { Download, CheckCircle2 } from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";

interface DownloadButtonProps {
  file: File | Blob;
  filename: string;
  originalSize?: number;
  compressedSize?: number;
  className?: string;
  children?: React.ReactNode;
}

export function DownloadButton({
  file,
  filename,
  originalSize,
  compressedSize,
  className,
  children,
}: DownloadButtonProps) {
  const handleDownload = () => {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cn("w-full max-w-4xl mx-auto", className)}>
      {/* Success Message */}
      <div className="mb-6 p-6 bg-primary-lighter border-2 border-primary rounded-xl flex items-center gap-4">
        <CheckCircle2 className="h-8 w-8 text-primary flex-shrink-0" />
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-1">
            Processing Complete
          </h3>
          <p className="text-sm text-gray-600">
            Your file is ready to download
          </p>
        </div>
      </div>

      {/* Download Button */}
      <button
        onClick={handleDownload}
        className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-primary hover:bg-primary-dark text-white font-semibold text-lg rounded-xl transition-colors shadow-md"
      >
        <Download className="h-6 w-6" />
        {children || "Download PDF"}
      </button>

      {/* File Size Comparison */}
      {originalSize && compressedSize && (
        <div className="mt-6 p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Original Size</p>
              <p className="text-lg font-semibold text-gray-800">
                {formatFileSize(originalSize)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 mb-1">Compressed Size</p>
              <p className="text-lg font-semibold text-primary">
                {formatFileSize(compressedSize)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">
                {Math.round(((originalSize - compressedSize) / originalSize) * 100)}%
              </p>
              <p className="text-xs text-gray-600">smaller</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
