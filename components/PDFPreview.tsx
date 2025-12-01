"use client";

import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface PDFPreviewProps {
  file: File | Blob | null;
  className?: string;
  onPageChange?: (page: number) => void;
  onClick?: (x: number, y: number, pageWidth: number, pageHeight: number) => void;
  onMove?: (x: number, y: number, pageWidth: number, pageHeight: number) => void;
  showClickable?: boolean;
}

export function PDFPreview({ file, className, onPageChange, onClick, onMove, showClickable = false }: PDFPreviewProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [scale, setScale] = useState(1.0);
  const [rotation, setRotation] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
      setScale(1.0);
      setRotation(0);

      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setPdfUrl(null);
    }
  }, [file]);

  const zoomIn = () => setScale((prev) => Math.min(prev + 0.2, 3.0));
  const zoomOut = () => setScale((prev) => Math.max(prev - 0.2, 0.5));
  const rotate = () => setRotation((prev) => (prev + 90) % 360);

  const convertToPDFCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return null;

    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const containerPadding = 16;
    const iframeWidth = 800;
    const iframeHeight = 600;
    
    const iframeX = (rect.width - iframeWidth * scale) / 2;
    const iframeY = (rect.height - iframeHeight * scale) / 2;

    const relativeX = (x - iframeX - containerPadding) / scale;
    const relativeY = (y - iframeY - containerPadding) / scale;

    if (relativeX >= 0 && relativeX <= iframeWidth && relativeY >= 0 && relativeY <= iframeHeight) {
      const pdfWidth = 612;
      const pdfHeight = 792;
      
      const pdfX = (relativeX / iframeWidth) * pdfWidth;
      const pdfY = (relativeY / iframeHeight) * pdfHeight;

      return { pdfX, pdfY, pdfWidth, pdfHeight };
    }
    return null;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onClick || !showClickable) return;
    
    const coords = convertToPDFCoords(e.clientX, e.clientY);
    if (coords) {
      onClick(coords.pdfX, coords.pdfY, coords.pdfWidth, coords.pdfHeight);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onMove || !showClickable) return;
    
    const coords = convertToPDFCoords(e.clientX, e.clientY);
    if (coords) {
      onMove(coords.pdfX, coords.pdfY, coords.pdfWidth, coords.pdfHeight);
    }
  };

  if (!file) {
    return (
      <div className={cn("flex items-center justify-center h-96 bg-gray-100 rounded-xl border-2 border-dashed border-gray-200", className)}>
        <p className="text-gray-600">No PDF loaded</p>
      </div>
    );
  }

  return (
    <div className={cn("bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden", className)}>
      {/* Controls */}
      <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span className="px-4 py-2 bg-white rounded-lg text-sm font-semibold text-gray-800 border border-gray-200">
            PDF Preview
          </span>
          {showClickable && (
            <span className="px-3 py-1 bg-primary-lighter text-primary text-xs font-medium rounded-lg border border-primary-light">
              Click to place
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            disabled={scale <= 0.5}
            className="p-2 rounded-lg bg-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-200"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <span className="px-3 py-2 bg-white rounded-lg text-xs font-semibold text-gray-800 border border-gray-200">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={zoomIn}
            disabled={scale >= 3.0}
            className="p-2 rounded-lg bg-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-200"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            onClick={rotate}
            className="p-2 rounded-lg bg-white hover:bg-primary hover:text-white transition-colors border border-gray-200"
            aria-label="Rotate"
          >
            <RotateCw className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div
        ref={containerRef}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        className={cn(
          "flex justify-center p-4 bg-gray-50 overflow-auto max-h-[600px] relative",
          showClickable && "cursor-crosshair"
        )}
      >
        {pdfUrl ? (
          <div
            style={{
              transform: `scale(${scale}) rotate(${rotation}deg)`,
              transformOrigin: "center center",
              transition: "transform 0.3s ease",
            }}
          >
            <iframe
              ref={iframeRef}
              src={`${pdfUrl}#toolbar=1&navpanes=1&scrollbar=1`}
              className="w-full min-h-[600px] border-0 pointer-events-none"
              style={{ width: "800px", height: "600px" }}
              title="PDF Preview"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-96">
            <div className="text-gray-600">Loading PDF...</div>
          </div>
        )}
      </div>
    </div>
  );
}
