"use client";

import { useCallback, useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, X } from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";

interface FileUploadProps {
  accept?: Record<string, string[]>;
  maxSize?: number;
  multiple?: boolean;
  onFile: (files: File[]) => void;
  className?: string;
}

export function FileUpload({
  accept,
  maxSize = 100 * 1024 * 1024, // 100MB default
  multiple = false,
  onFile,
  className,
}: FileUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndProcessFiles = useCallback(
    (selectedFiles: File[]) => {
      setError(null);

      if (selectedFiles.length === 0) return;

      const acceptedFiles: File[] = [];
      const rejectedFiles: any[] = [];

      selectedFiles.forEach((file) => {
        // Check file size
        if (file.size > maxSize) {
          rejectedFiles.push({
            file,
            errors: [{ code: "file-too-large" }],
          });
          return;
        }

        // Check file type
        const acceptTypes = accept || { "application/pdf": [".pdf"] };
        let fileExtension = "";
        const lastDot = file.name.lastIndexOf(".");
        if (lastDot !== -1 && lastDot < file.name.length - 1) {
          fileExtension = "." + file.name.substring(lastDot + 1).toLowerCase();
        }
        const isValidType = Object.entries(acceptTypes).some(([mime, exts]) => {
          return file.type === mime || (fileExtension && exts.includes(fileExtension));
        });

        if (!isValidType) {
          rejectedFiles.push({
            file,
            errors: [{ code: "file-invalid-type" }],
          });
          return;
        }

        acceptedFiles.push(file);
      });

      if (rejectedFiles.length > 0) {
        const rejection = rejectedFiles[0];
        if (rejection.errors[0]?.code === "file-too-large") {
          setError(`File is too large. Maximum size: ${formatFileSize(maxSize)}`);
        } else if (rejection.errors[0]?.code === "file-invalid-type") {
          setError("Invalid file type. Please upload a PDF file.");
        } else {
          setError("File upload failed. Please try again.");
        }
      }

      if (acceptedFiles.length > 0) {
        const newFiles = multiple ? acceptedFiles : [acceptedFiles[0]];
        setFiles(newFiles);
        onFile(newFiles);
      }
    },
    [maxSize, multiple, onFile, accept]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: any[]) => {
      if (rejectedFiles.length > 0) {
        const rejection = rejectedFiles[0];
        if (rejection.errors[0]?.code === "file-too-large") {
          setError(`File is too large. Maximum size: ${formatFileSize(maxSize)}`);
        } else if (rejection.errors[0]?.code === "file-invalid-type") {
          setError("Invalid file type. Please upload a PDF file.");
        } else {
          setError("File upload failed. Please try again.");
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        const newFiles = multiple ? acceptedFiles : [acceptedFiles[0]];
        setFiles(newFiles);
        onFile(newFiles);
      }
    },
    [maxSize, multiple, onFile]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: accept || { "application/pdf": [".pdf"] },
    maxSize,
    multiple,
    noClick: true, // Disable click on dropzone - only button works
    noKeyboard: false,
  });

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      validateAndProcessFiles(selectedFiles);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    if (newFiles.length === 0) {
      onFile([]);
    }
  };

  // Build accept string for native input
  const acceptString = accept
    ? Object.entries(accept)
        .flatMap(([mime, exts]) => [
          mime,
          ...exts.map((ext) => ext.replace(".", "")),
        ])
        .join(",")
    : "application/pdf,.pdf";

  return (
    <div className={cn("w-full max-w-3xl mx-auto", className)}>
      {/* Native file input - always works */}
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptString}
        multiple={multiple}
        onChange={handleFileInputChange}
        style={{ display: "none" }}
        id="file-upload-input"
      />

      <div
        {...getRootProps()}
        className={cn(
          "relative flex flex-col items-center justify-center min-h-[280px] p-8 rounded-2xl transition-all duration-300",
          "border-2 border-dashed",
          isDragActive
            ? "border-primary bg-primary-lighter cursor-grabbing"
            : "border-gray-200 bg-white hover:border-primary-light hover:bg-gray-50"
        )}
      >
        <input {...getInputProps()} />

        <div
          className={cn(
            "flex items-center justify-center h-16 w-16 rounded-full mb-4 transition-colors",
            isDragActive ? "bg-primary text-white" : "bg-primary-lighter text-primary"
          )}
        >
          <Upload className="h-8 w-8" />
        </div>
        <p className="text-xl font-semibold text-gray-800 mb-2">
          {isDragActive ? "Drop files here" : "Drag & Drop your PDF here"}
        </p>
        <p className="text-gray-600 mb-6">or</p>
        <label
          htmlFor="file-upload-input"
          onClick={(e) => e.stopPropagation()}
          className="px-6 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark transition-colors shadow-md mb-8 cursor-pointer inline-block relative z-50"
        >
          Choose File
        </label>
        <p className="absolute bottom-4 text-sm text-gray-400">
          Supported: PDF files up to {formatFileSize(maxSize)}
        </p>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-center">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {files.length > 0 && (
        <div className="mt-6 space-y-3">
          {files.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-lighter flex items-center justify-center">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-base font-medium text-gray-800">{file.name}</p>
                  <p className="text-sm text-gray-600">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <button
                onClick={() => removeFile(index)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Remove file"
              >
                <X className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
