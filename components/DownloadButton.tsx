"use client";

import { Download } from "lucide-react";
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
    <div className={cn("w-full", className)}>
      <button
        onClick={handleDownload}
        className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors shadow-lg hover:shadow-xl"
      >
        <Download className="h-5 w-5" />
        {children || "Download PDF"}
      </button>

      {originalSize && compressedSize && (
        <div className="mt-4 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Original: {formatFileSize(originalSize)}
              </p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Compressed: {formatFileSize(compressedSize)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {Math.round(((originalSize - compressedSize) / originalSize) * 100)}%
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">smaller</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

