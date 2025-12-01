"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { DownloadButton } from "@/components/DownloadButton";
import { rotatePDF } from "@/lib/pdf-utils";

export default function RotatePage() {
  const [file, setFile] = useState<File | null>(null);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [applyTo, setApplyTo] = useState<"all" | "selected">("all");
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);

  const handleFileSelect = async (files: File[]) => {
    if (files.length > 0) {
      const selectedFile = files[0];
      setFile(selectedFile);
      try {
        const { PDFDocument } = await import("pdf-lib");
        const arrayBuffer = await selectedFile.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        setPageCount(pdf.getPageCount());
        setSelectedPages([]);
      } catch (error) {
        console.error("Error loading PDF:", error);
      }
    }
  };

  const togglePage = (pageNum: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b)
    );
  };

  const handleRotate = async () => {
    if (!file) return;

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

      const pageIndices =
        applyTo === "all"
          ? []
          : selectedPages.map((p) => p - 1); // Convert to 0-indexed

      const rotatedBlob = await rotatePDF(file, pageIndices, angle);
      clearInterval(progressInterval);
      setProgress(100);

      setResult(rotatedBlob);
      setStatus("done");
    } catch (error) {
      console.error("Rotation error:", error);
      setStatus("error");
    }
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setResult(null);
    setPageCount(0);
    setSelectedPages([]);
  };

  return (
    <Layout
      title="Rotate PDF"
      description="Rotate pages 90°, 180°, or 270°"
      showBack
    >
      {status === "idle" && (
        <div className="max-w-3xl mx-auto space-y-6">
          <FileUpload
            accept={{ "application/pdf": [".pdf"] }}
            maxSize={100 * 1024 * 1024}
            onFile={handleFileSelect}
          />

          {file && pageCount > 0 && (
            <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Rotation Settings
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Rotation Angle
                  </label>
                  <div className="flex space-x-4">
                    {([90, 180, 270] as const).map((a) => (
                      <button
                        key={a}
                        onClick={() => setAngle(a)}
                        className={`
                          px-4 py-2 rounded-lg font-medium transition-colors
                          ${
                            angle === a
                              ? "bg-blue-600 text-white"
                              : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
                          }
                        `}
                      >
                        {a}°
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Apply To
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="applyTo"
                        value="all"
                        checked={applyTo === "all"}
                        onChange={(e) => setApplyTo(e.target.value as any)}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-gray-700 dark:text-gray-300">
                        All pages ({pageCount} pages)
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="applyTo"
                        value="selected"
                        checked={applyTo === "selected"}
                        onChange={(e) => setApplyTo(e.target.value as any)}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-gray-700 dark:text-gray-300">
                        Selected pages
                      </span>
                    </label>
                  </div>
                </div>

                {applyTo === "selected" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Select Pages
                    </label>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 max-h-60 overflow-y-auto p-2 bg-white dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700">
                      {Array.from({ length: pageCount }, (_, i) => i + 1).map(
                        (pageNum) => (
                          <button
                            key={pageNum}
                            onClick={() => togglePage(pageNum)}
                            className={`
                              px-3 py-2 rounded text-sm font-medium transition-colors
                              ${
                                selectedPages.includes(pageNum)
                                  ? "bg-blue-600 text-white"
                                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                              }
                            `}
                          >
                            {pageNum}
                          </button>
                        )
                      )}
                    </div>
                    {selectedPages.length > 0 && (
                      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        {selectedPages.length} page
                        {selectedPages.length > 1 ? "s" : ""} selected
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={handleRotate}
                disabled={applyTo === "selected" && selectedPages.length === 0}
                className="mt-6 w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Rotate PDF
              </button>
            </div>
          )}
        </div>
      )}

      {status === "processing" && (
        <div className="max-w-3xl mx-auto">
          <ProgressIndicator progress={progress} status="Rotating pages..." />
        </div>
      )}

      {status === "done" && result && file && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="p-6 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl">
            <h2 className="text-xl font-semibold text-green-900 dark:text-green-100 mb-2">
              ✓ Rotation Complete
            </h2>
          </div>
          <DownloadButton
            file={result}
            filename={file.name.replace(/\.pdf$/i, "_rotated.pdf")}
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
            Something went wrong while rotating your PDF.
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
