"use client";

import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { AlertCircle } from "lucide-react";

export default function PDFToWordPage() {
  return (
    <Layout
      title="PDF to Word"
      description="Convert PDF to editable .docx format"
      showBack
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <FileUpload
          accept={{ "application/pdf": [".pdf"] }}
          maxSize={100 * 1024 * 1024}
          onFile={() => {}}
        />
        <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-start space-x-3">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                Server-side processing required
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                PDF to Word conversion requires server-side processing with LibreOffice or similar tools. This feature will be available once the backend API is set up.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

