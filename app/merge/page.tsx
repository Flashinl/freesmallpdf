"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { DownloadButton } from "@/components/DownloadButton";
import { PDFPreview } from "@/components/PDFPreview";
import { mergePDFs } from "@/lib/pdf-utils";
import { ArrowUp, ArrowDown, X, Eye } from "lucide-react";

export default function MergePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleFileSelect = (newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (previewFile === files[index]) {
      setPreviewFile(null);
      setShowPreview(false);
    }
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === files.length - 1)
    ) {
      return;
    }
    const newFiles = [...files];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    [newFiles[index], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[index]];
    setFiles(newFiles);
  };

  const handlePreview = (file: File) => {
    setPreviewFile(file);
    setShowPreview(true);
  };

  const handleMerge = async () => {
    if (files.length < 2) return;

    setStatus("processing");
    setProgress(0);
    setShowPreview(false);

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

      const mergedBlob = await mergePDFs(files);
      clearInterval(progressInterval);
      setProgress(100);

      setResult(mergedBlob);
      setStatus("done");
      setShowPreview(true);
    } catch (error) {
      console.error("Merge error:", error);
      setStatus("error");
    }
  };

  const handleReset = () => {
    setFiles([]);
    setStatus("idle");
    setProgress(0);
    setResult(null);
    setPreviewFile(null);
    setShowPreview(false);
  };

  return (
    <Layout
      title="Merge PDF"
      description="Combine multiple PDFs into one document"
      showBack
    >
      {status === "idle" && (
        <div className="max-w-7xl mx-auto space-y-6">
          <FileUpload
            accept={{ "application/pdf": [".pdf"] }}
            maxSize={100 * 1024 * 1024}
            multiple={true}
            onFile={handleFileSelect}
          />

          {files.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* File List - Takes 1 column */}
              <div className="lg:col-span-1 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-text-primary dark:text-gray-100">
                    Files ({files.length})
                  </h3>
                  {files.length >= 2 && (
                    <button
                      onClick={handleMerge}
                      className="px-6 py-2 bg-olive-primary hover:bg-olive-dark text-white rounded-xl font-semibold transition-colors shadow-md"
                    >
                      Merge PDFs
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 rounded-xl border-2 border-olive-light dark:border-gray-700 shadow-card"
                    >
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <span className="text-sm font-bold text-olive-primary dark:text-olive-light w-6 flex-shrink-0">
                          {index + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-text-primary dark:text-gray-100 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-text-secondary dark:text-gray-400">
                            {(file.size / 1024).toFixed(2)} KB
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1 flex-shrink-0">
                        <button
                          onClick={() => handlePreview(file)}
                          className="p-2 rounded-lg hover:bg-olive-bgLight dark:hover:bg-gray-800 transition-colors"
                          aria-label="Preview"
                          title="Preview"
                        >
                          <Eye className="h-4 w-4 text-olive-primary dark:text-olive-light" />
                        </button>
                        <button
                          onClick={() => moveFile(index, "up")}
                          disabled={index === 0}
                          className="p-2 rounded-lg hover:bg-olive-bgLight dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-4 w-4 text-text-secondary dark:text-gray-400" />
                        </button>
                        <button
                          onClick={() => moveFile(index, "down")}
                          disabled={index === files.length - 1}
                          className="p-2 rounded-lg hover:bg-olive-bgLight dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-4 w-4 text-text-secondary dark:text-gray-400" />
                        </button>
                        <button
                          onClick={() => removeFile(index)}
                          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                          aria-label="Remove"
                        >
                          <X className="h-4 w-4 text-red-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {files.length < 2 && (
                  <p className="text-sm text-text-secondary dark:text-gray-400 text-center py-4">
                    Add at least 2 PDF files to merge
                  </p>
                )}
              </div>

              {/* Preview Panel - Takes 2 columns */}
              <div className="lg:col-span-2">
                {showPreview && previewFile ? (
                  <PDFPreview file={previewFile} className="w-full" />
                ) : (
                  <div className="flex items-center justify-center h-96 bg-olive-bgLight dark:bg-gray-800 rounded-xl border-2 border-dashed border-olive-light dark:border-gray-700">
                    <p className="text-text-secondary dark:text-gray-400">
                      Click the eye icon to preview a PDF
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {status === "processing" && (
        <div className="max-w-3xl mx-auto">
          <ProgressIndicator progress={progress} status="Merging PDFs..." />
        </div>
      )}

      {status === "done" && result && (
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Download Section - Takes 1 column */}
            <div className="lg:col-span-1 space-y-4">
              <div className="p-6 bg-olive-bgLight dark:bg-olive-dark/20 border-2 border-olive-primary dark:border-olive-light rounded-xl">
                <h2 className="text-xl font-bold text-text-primary dark:text-gray-100 mb-2">
                  ✓ Merge Complete
                </h2>
                <p className="text-sm text-text-secondary dark:text-gray-400 mb-4">
                  Your PDFs have been successfully merged
                </p>
                <DownloadButton
                  file={result}
                  filename="merged.pdf"
                />
                <button
                  onClick={handleReset}
                  className="w-full mt-4 py-2 text-sm text-text-secondary dark:text-gray-400 hover:text-olive-primary dark:hover:text-olive-light font-medium transition-colors"
                >
                  Merge Another
                </button>
              </div>
            </div>

            {/* Preview Section - Takes 2 columns */}
            <div className="lg:col-span-2">
              <PDFPreview file={result} className="w-full" />
            </div>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="max-w-3xl mx-auto p-6 bg-error-terracotta/10 dark:bg-error-terracotta/20 border-2 border-error-terracotta rounded-xl">
          <h2 className="text-xl font-semibold text-error-terracotta dark:text-red-400 mb-2">
            Error
          </h2>
          <p className="text-text-secondary dark:text-gray-300 mb-4">
            Something went wrong while merging your PDFs.
          </p>
          <button
            onClick={handleReset}
            className="px-6 py-3 bg-error-terracotta hover:bg-error-terracotta/80 text-white rounded-xl font-semibold transition-colors"
          >
            Try Again
          </button>
        </div>
      )}
    </Layout>
  );
}
