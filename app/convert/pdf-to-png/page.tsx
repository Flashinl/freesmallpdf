"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { DownloadButton } from "@/components/DownloadButton";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { pdfToImages } from "@/lib/pdf-convert-utils";
import { Loader2 } from "lucide-react";

export default function PDFToPNGPage() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  const handleFileSelect = (selectedFiles: File[]) => {
    if (selectedFiles.length > 0) {
      setFile(selectedFiles[0]);
      setStatus("idle");
      setImageFiles([]);
    }
  };

  const handleConvert = async () => {
    if (!file) return;

    setStatus("processing");
    setProgress(0);
    setImageFiles([]);

    try {
      const images = await pdfToImages(
        file,
        "png",
        2.0,
        (prog, text) => {
          setProgress(prog);
          setStatusText(text);
        }
      );

      setImageFiles(images);
      setStatus("done");
    } catch (error) {
      console.error("Conversion error:", error);
      alert("Failed to convert PDF: " + (error instanceof Error ? error.message : String(error)));
      setStatus("idle");
    }
  };

  return (
    <Layout
      title="PDF to PNG"
      description="Export pages as PNG images"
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
                  Convert to PNG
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

        {status === "done" && imageFiles.length > 0 && (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">
                ✓ Successfully converted {imageFiles.length} page{imageFiles.length !== 1 ? "s" : ""} to PNG
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-800">Download Images:</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {imageFiles.map((imageFile, index) => (
                  <DownloadButton
                    key={index}
                    file={imageFile}
                    filename={imageFile.name}
                    className="w-full"
                  >
                    <div className="flex items-center gap-2">
                      <span>📄</span>
                      <span className="text-sm">{imageFile.name}</span>
                    </div>
                  </DownloadButton>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                setFile(null);
                setStatus("idle");
                setImageFiles([]);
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
