"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { DownloadButton } from "@/components/DownloadButton";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { PDFDocument } from "pdf-lib";

export default function UnlockPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "processing" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [unlockedBlob, setUnlockedBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFiles: File[]) => {
    if (selectedFiles.length > 0) {
      setFile(selectedFiles[0]);
      setStatus("idle");
      setUnlockedBlob(null);
    }
  };

  const handleUnlock = async () => {
    if (!file) return;

    setStatus("processing");
    setProgress(10);
    setStatusText("Loading PDF...");

    try {
      const arrayBuffer = await file.arrayBuffer();
      setProgress(30);
      setStatusText("Loading PDF...");

      // Try to load the PDF - if it's encrypted, pdf-lib will need the password
      let pdfDoc: PDFDocument;
      try {
        // First try without password (in case it's not encrypted)
        pdfDoc = await PDFDocument.load(arrayBuffer);
      } catch (loadError: any) {
        // If loading fails and we have a password, try with password
        if (password && (loadError.message.includes("password") || loadError.message.includes("encrypted"))) {
          setProgress(40);
          setStatusText("PDF is encrypted, using password...");
          pdfDoc = await PDFDocument.load(arrayBuffer, {
            password: password,
          });
        } else {
          throw loadError;
        }
      }

      setProgress(60);
      setStatusText("Removing protection...");

      // Create unlocked version by saving without encryption
      const pdfBytes = await pdfDoc.save({
        useObjectStreams: false,
        addDefaultPage: false,
      });

      setProgress(90);
      setStatusText("Finalizing...");

      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      setUnlockedBlob(blob);
      setStatus("done");
      setProgress(100);
      setStatusText("PDF unlocked!");
    } catch (error) {
      console.error("Unlock error:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      if (errorMessage.includes("password") || errorMessage.includes("encrypted")) {
        alert(
          "Failed to unlock PDF. Please ensure you've entered the correct password. " +
          "If the PDF is not password-protected, leave the password field empty."
        );
      } else {
        alert("Failed to unlock PDF: " + errorMessage);
      }
      setStatus("idle");
    }
  };

  return (
    <Layout
      title="Unlock PDF"
      description="Remove password protection"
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
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> If your PDF is password-protected, enter the password below. 
                    If it's not encrypted, leave the password field empty.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password (if required)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter password if PDF is encrypted"
                  />
                </div>

                <button
                  onClick={handleUnlock}
                  className="w-full px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors shadow-md hover:shadow-lg"
                >
                  Unlock PDF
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

        {status === "done" && unlockedBlob && (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">
                ✓ PDF unlocked successfully
              </p>
              <p className="text-sm text-green-700 mt-2">
                The password protection has been removed. You can now open the PDF without a password.
              </p>
            </div>

            <DownloadButton
              file={new File([unlockedBlob], file!.name.replace(/\.pdf$/i, "_unlocked.pdf"), { type: "application/pdf" })}
              filename={file!.name.replace(/\.pdf$/i, "_unlocked.pdf")}
              className="w-full"
            />

            <button
              onClick={() => {
                setFile(null);
                setPassword("");
                setStatus("idle");
                setUnlockedBlob(null);
              }}
              className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
            >
              Unlock Another PDF
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
