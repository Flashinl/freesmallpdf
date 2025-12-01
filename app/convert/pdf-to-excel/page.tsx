"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { DownloadButton } from "@/components/DownloadButton";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { pdfToExcel } from "@/lib/pdf-convert-utils";

export default function PDFToExcelPage() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [excelFile, setExcelFile] = useState<File | null>(null);

  const handleFileSelect = (selectedFiles: File[]) => {
    if (selectedFiles.length > 0) {
      setFile(selectedFiles[0]);
      setStatus("idle");
      setExcelFile(null);
    }
  };

  const handleConvert = async () => {
    if (!file) return;

    setStatus("processing");
    setProgress(0);

    try {
      const excel = await pdfToExcel(file, (prog, text) => {
        setProgress(prog);
        setStatusText(text);
      });

      setExcelFile(excel);
      setStatus("done");
    } catch (error) {
      console.error("Conversion error:", error);
      alert("Failed to convert PDF: " + (error instanceof Error ? error.message : String(error)));
      setStatus("idle");
    }
  };

  return (
    <Layout
      title="PDF to Excel"
      description="Extract tables to .xlsx format"
      showBack
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {status === "idle" && (
          <>
            <FileUpload
              accept={{ "application/pdf": [".pdf"] }}
              maxSize={100 * 1024 * 1024}
              onFile={handleFileSelect}
            />

            {file && (
              <div className="flex justify-center">
                <button
                  onClick={handleConvert}
                  className="px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors shadow-md hover:shadow-lg"
                >
                  Convert to Excel
                </button>
              </div>
            )}
          </>
        )}

        {status === "processing" && (
          <div className="space-y-4">
            <ProgressIndicator progress={progress} status={statusText} />
          </div>
        )}

        {status === "done" && excelFile && (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">
                ✓ Successfully converted PDF to Excel
              </p>
            </div>

            <DownloadButton
              file={excelFile}
              filename={excelFile.name}
              className="w-full"
            />

            <button
              onClick={() => {
                setFile(null);
                setStatus("idle");
                setExcelFile(null);
              }}
              className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
            >
              Convert Another PDF
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
