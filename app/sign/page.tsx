"use client";

import { useState, useRef } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { DownloadButton } from "@/components/DownloadButton";
import { PDFDocument, rgb } from "pdf-lib";
import { AlertCircle } from "lucide-react";

export default function SignPage() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);

  const handleFileSelect = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
    }
  };

  const handleSign = async () => {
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

      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width, height } = firstPage.getSize();
      
      // Placeholder signature - in production, you'd embed an actual signature image
      firstPage.drawText("Signature", {
        x: width - 100,
        y: 50,
        size: 12,
        color: rgb(0, 0, 0),
      });

      const pdfBytes = await pdfDoc.save();
      const signedBlob = new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
      clearInterval(progressInterval);
      setProgress(100);

      setResult(signedBlob);
      setStatus("done");
    } catch (error) {
      console.error("Sign error:", error);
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
      title="Sign PDF"
      description="Add electronic signature to your PDF"
      showBack
    >
      {status === "idle" && (
        <div className="max-w-3xl mx-auto space-y-6">
          <FileUpload
            accept={{ "application/pdf": [".pdf"] }}
            maxSize={100 * 1024 * 1024}
            onFile={handleFileSelect}
          />

          {file && (
            <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg mb-4">
                <div className="flex items-start space-x-3">
                  <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                      Basic Signature Tool
                    </p>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      This is a basic implementation. For full signature functionality with drawing/upload, additional development is needed.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSign}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Add Signature to PDF
              </button>
            </div>
          )}
        </div>
      )}

      {status === "processing" && (
        <div className="max-w-3xl mx-auto">
          <ProgressIndicator progress={progress} status="Adding signature..." />
        </div>
      )}

      {status === "done" && result && file && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="p-6 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl">
            <h2 className="text-xl font-semibold text-green-900 dark:text-green-100 mb-2">
              ✓ Signature Added
            </h2>
          </div>
          <DownloadButton
            file={result}
            filename={file.name.replace(/\.pdf$/i, "_signed.pdf")}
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
            Something went wrong while adding the signature.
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

