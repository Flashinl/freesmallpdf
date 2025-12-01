"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { DownloadButton } from "@/components/DownloadButton";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { PDFDocument } from "pdf-lib";

export default function ProtectPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "processing" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [protectedBlob, setProtectedBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFiles: File[]) => {
    if (selectedFiles.length > 0) {
      setFile(selectedFiles[0]);
      setStatus("idle");
      setProtectedBlob(null);
    }
  };

  const handleProtect = async () => {
    if (!file) return;
    if (!password) {
      alert("Please enter a password");
      return;
    }
    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    setStatus("processing");
    setProgress(10);
    setStatusText("Loading PDF...");

    try {
      const arrayBuffer = await file.arrayBuffer();
      setProgress(30);
      setStatusText("Loading PDF...");

      // Load the PDF first to ensure it's valid
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      
      setProgress(50);
      setStatusText("Preparing encryption...");

      // Save the PDF first to get clean bytes
      const pdfBytes = await pdfDoc.save({
        useObjectStreams: false,
        addDefaultPage: false,
      });

      setProgress(70);
      setStatusText("Encrypting PDF with password...");

      // Dynamically import the encryption library to avoid SSR issues
      let encryptedPdfBytes: Uint8Array;
      try {
        const encryptModule = await import("@pdfsmaller/pdf-encrypt-lite");
        const { encryptPDF } = encryptModule;
        
        // Encrypt the PDF with password using @pdfsmaller/pdf-encrypt-lite
        // Use the same password for both user and owner password
        encryptedPdfBytes = await encryptPDF(
          new Uint8Array(pdfBytes),
          password,
          password // Using same password for owner password
        );
      } catch (encryptError) {
        console.error("Encryption library error:", encryptError);
        throw new Error(
          "Failed to load encryption library. Please refresh the page and try again. " +
          (encryptError instanceof Error ? encryptError.message : String(encryptError))
        );
      }

      setProgress(90);
      setStatusText("Finalizing...");

      const blob = new Blob([encryptedPdfBytes], { type: "application/pdf" });

      setProtectedBlob(blob);
      setStatus("done");
      setProgress(100);
      setStatusText("PDF protected!");
    } catch (error) {
      console.error("Protection error:", error);
      alert("Failed to protect PDF: " + (error instanceof Error ? error.message : String(error)));
      setStatus("idle");
    }
  };

  return (
    <Layout
      title="Protect PDF"
      description="Add password protection"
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
            <div className="p-4 bg-primary-lighter border border-primary-light rounded-xl shadow-card">
              <p className="text-sm text-gray-800">
                <strong>✓ Client-side encryption:</strong> Your PDF will be encrypted with a password 
                entirely in your browser. The password is never sent to any server.
              </p>
            </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                      placeholder="Enter password"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                      placeholder="Confirm password"
                    />
                  </div>
                </div>

                <button
                  onClick={handleProtect}
                  className="w-full px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-all duration-300 shadow-card hover:shadow-card-hover hover:-translate-y-1"
                >
                  Protect PDF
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

        {status === "done" && protectedBlob && (
          <div className="space-y-4">
            <div className="p-4 bg-primary-lighter border border-primary-light rounded-xl shadow-card">
              <p className="text-gray-800 font-medium">
                ✓ PDF encrypted successfully
              </p>
              <p className="text-sm text-gray-600 mt-2">
                Your PDF is now password protected. You'll need to enter the password to open it.
              </p>
            </div>

            <DownloadButton
              file={new File([protectedBlob], file!.name.replace(/\.pdf$/i, "_protected.pdf"), { type: "application/pdf" })}
              filename={file!.name.replace(/\.pdf$/i, "_protected.pdf")}
              className="w-full"
            />

            <button
              onClick={() => {
                setFile(null);
                setPassword("");
                setConfirmPassword("");
                setStatus("idle");
                setProtectedBlob(null);
              }}
              className="w-full px-4 py-2 bg-white border border-gray-200 hover:bg-primary-lighter hover:border-primary-light text-gray-700 rounded-xl transition-all duration-300 shadow-card hover:shadow-card-hover hover:-translate-y-1"
            >
              Protect Another PDF
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
