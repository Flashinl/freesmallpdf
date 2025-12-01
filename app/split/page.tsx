"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { splitPDF } from "@/lib/pdf-utils";
import { Download } from "lucide-react";
import { formatFileSize } from "@/lib/utils";

export default function SplitPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [splitMode, setSplitMode] = useState<"range" | "every">("range");
  const [pageRanges, setPageRanges] = useState<string>("");
  const [everyNPages, setEveryNPages] = useState<number>(1);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{ blob: Blob; filename: string }[]>([]);

  const handleFileSelect = async (files: File[]) => {
    if (files.length > 0) {
      const selectedFile = files[0];
      setFile(selectedFile);
      try {
        const { PDFDocument } = await import("pdf-lib");
        const arrayBuffer = await selectedFile.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        setPageCount(pdf.getPageCount());
      } catch (error) {
        console.error("Error loading PDF:", error);
      }
    }
  };

  const parsePageRanges = (ranges: string, totalPages: number): Array<{ start: number; end: number }> => {
    const result: Array<{ start: number; end: number }> = [];
    const parts = ranges.split(",").map((p) => p.trim());

    for (const part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map((n) => parseInt(n.trim()));
        if (!isNaN(start) && !isNaN(end)) {
          result.push({
            start: Math.max(0, start - 1),
            end: Math.min(totalPages - 1, end - 1),
          });
        }
      } else {
        const page = parseInt(part);
        if (!isNaN(page) && page >= 1 && page <= totalPages) {
          const pageIndex = page - 1;
          result.push({ start: pageIndex, end: pageIndex });
        }
      }
    }

    return result;
  };

  const handleSplit = async () => {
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

      let ranges: Array<{ start: number; end: number }>;
      if (splitMode === "range") {
        ranges = parsePageRanges(pageRanges, pageCount);
      } else {
        ranges = [];
        for (let i = 0; i < pageCount; i += everyNPages) {
          ranges.push({
            start: i,
            end: Math.min(i + everyNPages - 1, pageCount - 1),
          });
        }
      }

      const blobs = await splitPDF(file, ranges);
      clearInterval(progressInterval);
      setProgress(100);

      const newResults = blobs.map((blob, index) => ({
        blob,
        filename: file.name.replace(
          /\.pdf$/i,
          `_part_${index + 1}.pdf`
        ),
      }));

      setResults(newResults);
      setStatus("done");
    } catch (error) {
      console.error("Split error:", error);
      setStatus("error");
    }
  };

  const handleDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setPageCount(0);
    setResults([]);
    setPageRanges("");
    setEveryNPages(1);
  };

  return (
    <Layout
      title="Split PDF"
      description="Divide PDF into multiple files"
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
                Split Options
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="flex items-center space-x-3 mb-3">
                    <input
                      type="radio"
                      name="splitMode"
                      value="range"
                      checked={splitMode === "range"}
                      onChange={(e) => setSplitMode(e.target.value as any)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-gray-700 dark:text-gray-300">
                      Split by page ranges
                    </span>
                  </label>
                  {splitMode === "range" && (
                    <div className="ml-7">
                      <input
                        type="text"
                        value={pageRanges}
                        onChange={(e) => setPageRanges(e.target.value)}
                        placeholder="e.g., 1-3, 5, 7-10"
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                      />
                      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Enter page ranges (e.g., 1-3, 5, 7-10). Total pages: {pageCount}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="flex items-center space-x-3 mb-3">
                    <input
                      type="radio"
                      name="splitMode"
                      value="every"
                      checked={splitMode === "every"}
                      onChange={(e) => setSplitMode(e.target.value as any)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-gray-700 dark:text-gray-300">
                      Split every N pages
                    </span>
                  </label>
                  {splitMode === "every" && (
                    <div className="ml-7">
                      <input
                        type="number"
                        min="1"
                        max={pageCount}
                        value={everyNPages}
                        onChange={(e) => setEveryNPages(parseInt(e.target.value) || 1)}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                      />
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleSplit}
                className="mt-6 w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Split PDF
              </button>
            </div>
          )}
        </div>
      )}

      {status === "processing" && (
        <div className="max-w-3xl mx-auto">
          <ProgressIndicator progress={progress} status="Splitting PDF..." />
        </div>
      )}

      {status === "done" && results.length > 0 && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="p-6 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl">
            <h2 className="text-xl font-semibold text-green-900 dark:text-green-100 mb-2">
              ✓ Split Complete
            </h2>
            <p className="text-green-700 dark:text-green-300">
              Created {results.length} file{results.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="space-y-3">
            {results.map((result, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {result.filename}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(result.blob.size)}
                  </p>
                </div>
                <button
                  onClick={() => handleDownload(result.blob, result.filename)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>

          {results.length > 1 && (
            <button
              onClick={() => {
                results.forEach((result) => {
                  handleDownload(result.blob, result.filename);
                });
              }}
              className="w-full px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-medium"
            >
              Download All
            </button>
          )}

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
            Something went wrong while splitting your PDF.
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
