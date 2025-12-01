"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { DownloadButton } from "@/components/DownloadButton";
import { imagesToPDF } from "@/lib/image-utils";
import { X } from "lucide-react";
import { formatFileSize } from "@/lib/utils";

export default function ImageToPDFPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);

  const handleFileSelect = (newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleConvert = async () => {
    if (files.length === 0) return;

    setStatus("processing");
    setProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const pdfBlob = await imagesToPDF(files);
      clearInterval(progressInterval);
      setProgress(100);

      setResult(pdfBlob);
      setStatus("done");
    } catch (error) {
      console.error("Conversion error:", error);
      setStatus("error");
    }
  };

  const handleReset = () => {
    setFiles([]);
    setStatus("idle");
    setProgress(0);
    setResult(null);
  };

  return (
    <Layout
      title="Image to PDF"
      description="Convert JPG, PNG, and other images to PDF"
      showBack
    >
      {status === "idle" && (
        <div className="max-w-3xl mx-auto space-y-6">
          <FileUpload
            accept={{
              "image/*": [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"],
            }}
            maxSize={50 * 1024 * 1024}
            multiple={true}
            onFile={handleFileSelect}
          />

          {files.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Images ({files.length})
                </h3>
                <button
                  onClick={handleConvert}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Convert to PDF
                </button>
              </div>

              <div className="space-y-2">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
                  >
                    <div className="flex items-center space-x-3 flex-1">
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-8">
                        {index + 1}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatFileSize(file.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFile(index)}
                      className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                      aria-label="Remove"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {status === "processing" && (
        <div className="max-w-3xl mx-auto">
          <ProgressIndicator progress={progress} status="Converting images to PDF..." />
        </div>
      )}

      {status === "done" && result && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="p-6 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl">
            <h2 className="text-xl font-semibold text-green-900 dark:text-green-100 mb-2">
              ✓ Conversion Complete
            </h2>
          </div>
          <DownloadButton
            file={result}
            filename="converted.pdf"
          />
          <button
            onClick={handleReset}
            className="w-full py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
          >
            Process Another File
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="max-w-3xl mx-auto p-6 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl">
          <h2 className="text-xl font-semibold text-red-900 dark:text-red-100 mb-2">
            Error
          </h2>
          <p className="text-red-700 dark:text-red-300 mb-4">
            Something went wrong while converting your images.
          </p>
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      )}
    </Layout>
  );
}
