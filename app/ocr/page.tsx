"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { DownloadButton } from "@/components/DownloadButton";
import * as ocrUtils from "@/lib/ocr-utils";
const extractTextFromPDF = ocrUtils.extractTextFromPDF;
const performOCR = ocrUtils.performOCR;
import { FileText, Download } from "lucide-react";

export default function OCRPage() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [progressStatus, setProgressStatus] = useState("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [result, setResult] = useState<Blob | null>(null);
  const [extractedText, setExtractedText] = useState<string>("");
  const [mode, setMode] = useState<"extract" | "searchable">("searchable");

  const handleFileSelect = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setStatus("idle");
      setResult(null);
      setExtractedText("");
      setErrorMessage("");
    }
  };

  const handleOCR = async () => {
    if (!file) return;

    setStatus("processing");
    setProgress(0);
    setProgressStatus("Starting OCR...");
    setErrorMessage("");

    try {
      if (mode === "extract") {
        // Extract text only
        const text = await extractTextFromPDF(file, (prog, stat) => {
          setProgress(prog);
          setProgressStatus(stat);
        });
        setExtractedText(text);
        setStatus("done");
      } else {
        // Create searchable PDF
        const ocrBlob = await performOCR(file, (prog, stat) => {
          setProgress(prog);
          setProgressStatus(stat);
        });
        setResult(ocrBlob);
        setStatus("done");
      }
    } catch (error) {
      console.error("OCR error (full):", error);
      console.error("OCR error type:", typeof error);
      console.error("OCR error constructor:", error?.constructor?.name);
      
      setStatus("error");
      setProgress(0);
      
      // Extract error message more robustly
      let errorMsg = "An unknown error occurred during OCR processing";
      
      if (error instanceof Error) {
        errorMsg = error.message || error.toString();
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
      } else if (typeof error === "string") {
        errorMsg = error;
      } else if (error && typeof error === "object") {
        const msg = (error as any).message || (error as any).error || (error as any).reason || JSON.stringify(error);
        errorMsg = String(msg);
        console.error("Error object:", error);
        console.error("Error object keys:", Object.keys(error));
      }
      
      console.error("Final error message to display:", errorMsg);
      
      setErrorMessage(errorMsg);
      setProgressStatus(errorMsg);
    }
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setResult(null);
    setExtractedText("");
    setProgressStatus("");
    setErrorMessage("");
  };

  const downloadText = () => {
    const blob = new Blob([extractedText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file?.name.replace(/\.pdf$/i, "_extracted_text.txt") || "extracted_text.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Layout
      title="OCR PDF"
      description="Make scanned documents searchable with client-side OCR"
      showBack
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {status === "idle" && (
          <>
            <FileUpload
              accept={{ "application/pdf": [".pdf"] }}
              maxSize={100 * 1024 * 1024}
              onFile={handleFileSelect}
            />

            {file && (
              <div className="space-y-6">
                <div className="p-6 bg-surface-light rounded-xl border border-primary/10 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    OCR Mode
                  </h3>
                  <div className="flex gap-4">
                    <button
                      onClick={() => setMode("searchable")}
                      className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${
                        mode === "searchable"
                          ? "bg-primary text-white shadow-md"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Make Searchable PDF
                    </button>
                    <button
                      onClick={() => setMode("extract")}
                      className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${
                        mode === "extract"
                          ? "bg-primary text-white shadow-md"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      Extract Text Only
                    </button>
                  </div>
                  <p className="text-sm text-gray-600 mt-4">
                    {mode === "searchable"
                      ? "Creates a new PDF with searchable text layers. Processing runs entirely on your computer."
                      : "Extracts all text from the PDF and displays it. Faster but doesn't modify the PDF."}
                  </p>
                </div>

                <button
                  onClick={handleOCR}
                  className="w-full px-8 py-4 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors shadow-md"
                >
                  Start OCR Processing
                </button>
              </div>
            )}

            <div className="p-4 bg-primary-lighter border border-primary-light rounded-xl">
              <p className="text-sm text-gray-700">
                <strong>Privacy First:</strong> All OCR processing happens on your computer. 
                Your files never leave your browser. This may take a few minutes for large documents.
              </p>
            </div>
          </>
        )}

        {status === "processing" && (
          <div className="space-y-4">
            <ProgressIndicator progress={progress} status={progressStatus} />
            <p className="text-sm text-gray-600 text-center">
              This may take a few minutes. Please keep this tab open.
            </p>
          </div>
        )}

        {status === "done" && (
          <div className="space-y-6">
            {mode === "searchable" && result ? (
              <>
                <div className="p-6 bg-primary-lighter border-2 border-primary rounded-xl">
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    ✓ OCR Complete!
                  </h2>
                  <p className="text-sm text-gray-700">
                    Your PDF now has searchable text layers. Download it below.
                  </p>
                </div>
                <DownloadButton
                  file={result}
                  filename={file?.name.replace(/\.pdf$/i, "_ocr.pdf") || "ocr.pdf"}
                />
              </>
            ) : extractedText ? (
              <>
                <div className="p-6 bg-primary-lighter border-2 border-primary rounded-xl">
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    ✓ Text Extraction Complete!
                  </h2>
                  <p className="text-sm text-gray-700 mb-4">
                    Extracted text from your PDF:
                  </p>
                </div>
                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm max-h-96 overflow-auto">
                  <pre className="text-sm text-gray-800 whitespace-pre-wrap font-sans">
                    {extractedText || "No text could be extracted."}
                  </pre>
                </div>
                <button
                  onClick={downloadText}
                  className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors shadow-md"
                >
                  <Download className="h-5 w-5" />
                  Download as Text File
                </button>
              </>
            ) : null}

            <button
              onClick={handleReset}
              className="w-full py-3 text-gray-600 hover:text-primary font-medium transition-colors"
            >
              Process Another PDF
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="p-6 bg-red-50 border-2 border-red-200 rounded-xl">
            <h2 className="text-xl font-bold text-red-800 mb-2">
              OCR Error
            </h2>
            <p className="text-sm text-red-700 mb-4 font-medium">
              {errorMessage || progressStatus || "Something went wrong during OCR processing. Please try again."}
            </p>
            {errorMessage && errorMessage.length > 100 && (
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer text-red-600 hover:text-red-800 font-medium">
                  Show technical details
                </summary>
                <pre className="mt-2 p-3 bg-red-100 rounded overflow-auto max-h-40 text-red-800">
                  {errorMessage}
                </pre>
              </details>
            )}
            {errorMessage && (
              <details className="mt-2 text-xs text-red-600">
                <summary className="cursor-pointer hover:text-red-800">Technical details</summary>
                <pre className="mt-2 p-2 bg-red-100 rounded overflow-auto max-h-32">
                  {errorMessage}
                </pre>
              </details>
            )}
            <button
              onClick={handleReset}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
