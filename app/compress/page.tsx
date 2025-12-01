"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { DownloadButton } from "@/components/DownloadButton";
import { compressPDF } from "@/lib/pdf-utils";
import { formatFileSize } from "@/lib/utils";

export default function CompressPage() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<"light" | "balanced" | "maximum">("balanced");
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);

  const handleFileSelect = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
    }
  };

  const handleCompress = async () => {
    if (!file) return;

    setStatus("processing");
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const compressedBlob = await compressPDF(file, level);
      clearInterval(progressInterval);
      setProgress(100);

      setResult(compressedBlob);
      setStatus("done");
    } catch (error) {
      console.error("Compression error:", error);
      setStatus("error");
    }
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setResult(null);
  };

  return (
    <Layout
      title="Compress PDF"
      description="Reduce file size without losing quality"
      showBack
    >
      {status === "idle" && (
        <div className="max-w-4xl mx-auto space-y-8">
          <FileUpload
            accept={{ "application/pdf": [".pdf"] }}
            maxSize={100 * 1024 * 1024}
            onFile={handleFileSelect}
          />

          {file && (
            <div className="p-8 bg-white dark:bg-gray-900 rounded-xl border-2 border-olive-light dark:border-gray-700 shadow-card">
              <h3 className="text-2xl font-bold text-text-primary dark:text-gray-100 mb-6">
                Compression Level
              </h3>
              <div className="space-y-4">
                {(["light", "balanced", "maximum"] as const).map((lvl) => (
                  <label
                    key={lvl}
                    className="flex items-center space-x-4 cursor-pointer p-4 rounded-xl hover:bg-olive-bgLight dark:hover:bg-gray-800 transition-colors border-2 border-transparent hover:border-olive-light"
                  >
                    <input
                      type="radio"
                      name="level"
                      value={lvl}
                      checked={level === lvl}
                      onChange={(e) => setLevel(e.target.value as any)}
                      className="w-5 h-5 text-olive-primary focus:ring-olive-primary"
                    />
                    <span className="text-lg text-text-primary dark:text-gray-300 font-medium">
                      {lvl === "light" && "Light (best quality)"}
                      {lvl === "balanced" && "Balanced (recommended)"}
                      {lvl === "maximum" && "Maximum (smallest size)"}
                    </span>
                  </label>
                ))}
              </div>
              <button
                onClick={handleCompress}
                className="mt-8 w-full px-8 py-5 bg-olive-primary hover:bg-olive-dark text-white font-semibold text-lg rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-[1.02]"
              >
                Compress PDF
              </button>
            </div>
          )}
        </div>
      )}

      {status === "processing" && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="p-8 bg-white dark:bg-gray-900 rounded-xl border-2 border-olive-light dark:border-gray-700 shadow-card">
            <p className="text-lg font-semibold text-text-primary dark:text-gray-300 mb-4">
              {file?.name}
            </p>
            <ProgressIndicator progress={progress} status="Compressing..." />
          </div>
        </div>
      )}

      {status === "done" && result && file && (
        <div className="max-w-4xl mx-auto space-y-6">
          <DownloadButton
            file={result}
            filename={file.name.replace(/\.pdf$/i, "_compressed.pdf")}
            originalSize={file.size}
            compressedSize={result.size}
          />
          <button
            onClick={handleReset}
            className="w-full py-3 text-base text-text-secondary dark:text-gray-400 hover:text-olive-primary dark:hover:text-olive-light font-medium transition-colors"
          >
            Process Another File
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="max-w-4xl mx-auto p-8 bg-error-terracotta/10 dark:bg-error-terracotta/20 border-2 border-error-terracotta rounded-xl">
          <h2 className="text-2xl font-bold text-error-terracotta dark:text-red-400 mb-3">
            Error
          </h2>
          <p className="text-text-secondary dark:text-gray-300 mb-6 text-lg">
            Something went wrong while compressing your PDF.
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
