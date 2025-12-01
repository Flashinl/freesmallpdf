"use client";

import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { FileUpload } from "@/components/FileUpload";
import { PDFPreview } from "@/components/PDFPreview";
import { EditablePDFPreview } from "@/components/EditablePDFPreview";
import { Type, Image as ImageIcon, Square, Download, X, Circle, Minus } from "lucide-react";
import { PDFDocument, rgb } from "pdf-lib";
import { extractTextFromPDF } from "@/lib/ocr-utils";
import { ProgressIndicator } from "@/components/ProgressIndicator";

type ShapeType = "rectangle" | "circle" | "line";

export default function EditPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [pageOrder, setPageOrder] = useState<number[]>([]); // Track page order (1-indexed)
  const [showReorder, setShowReorder] = useState(false);
  const [draggedPage, setDraggedPage] = useState<number | null>(null);
  const [editMode, setEditMode] = useState<"text" | "image" | "shape" | null>(null);
  
  // Text state
  const [textContent, setTextContent] = useState("");
  const [textPosition, setTextPosition] = useState<{ x: number; y: number } | null>(null);
  const [textSize, setTextSize] = useState(12);
  const [textColor, setTextColor] = useState("#000000");
  
  // Image state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePosition, setImagePosition] = useState<{ x: number; y: number } | null>(null);
  const [imageSize, setImageSize] = useState({ width: 100, height: 100 });
  const imageInputRef = useRef<HTMLInputElement>(null);
  
  // Shape state
  const [shapeType, setShapeType] = useState<ShapeType>("rectangle");
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null);
  const [shapeEnd, setShapeEnd] = useState<{ x: number; y: number } | null>(null);
  const [shapeColor, setShapeColor] = useState("#000000");
  const [shapeStrokeWidth, setShapeStrokeWidth] = useState(2);
  const [isDrawing, setIsDrawing] = useState(false);

  // OCR state - automatic extraction
  const [extractedText, setExtractedText] = useState<string>("");
  const [editedText, setEditedText] = useState<string>("");
  const [isExtractingText, setIsExtractingText] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("");
  const [ocrError, setOcrError] = useState<string>("");
  const [hasAttemptedOCR, setHasAttemptedOCR] = useState(false);

  // Auto-extract text when PDF is loaded - always run OCR by default
  useEffect(() => {
    if (file && !hasAttemptedOCR && !isExtractingText) {
      handleAutoExtractText();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const handleFileSelect = async (files: File[]) => {
    if (files.length > 0) {
      const selectedFile = files[0];
      setFile(selectedFile);
      setPdfBlob(selectedFile);
      setCurrentPage(1);
      setTextPosition(null);
      setImagePosition(null);
      setShapeStart(null);
      setShapeEnd(null);
      setExtractedText("");
      setEditedText("");
      setOcrError("");
      setHasAttemptedOCR(false);
      setShowReorder(false);
      
      // Get total pages and initialize page order
      try {
        const { getPdfJs } = await import("@/lib/ocr-utils");
        const pdfjsLib = await getPdfJs();
        if (pdfjsLib) {
          const arrayBuffer = await selectedFile.arrayBuffer();
          const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
          const pdf = await loadingTask.promise;
          const pages = pdf.numPages;
          setTotalPages(pages);
          setPageOrder(Array.from({ length: pages }, (_, i) => i + 1)); // Initialize with original order
        }
      } catch (error) {
        console.error("Error getting page count:", error);
      }
    }
  };

  const handleAutoExtractText = async () => {
    if (!file || isExtractingText) return;

    setIsExtractingText(true);
    setOcrProgress(0);
    setOcrStatus("Extracting text from PDF...");
    setOcrError("");
    setHasAttemptedOCR(true);

    try {
      const text = await extractTextFromPDF(file, (progress, status) => {
        setOcrProgress(progress);
        setOcrStatus(status);
      });

      if (text && text !== "No text could be extracted from this PDF.") {
        setExtractedText(text);
        setEditedText(text);
        setOcrError("");
      } else {
        setOcrError("No text could be extracted from this PDF. It may be an image-only PDF or the OCR failed.");
      }
    } catch (error) {
      console.error("OCR error:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      setOcrError(`OCR failed: ${errorMessage}. You can still edit the PDF manually.`);
      // Still allow manual editing even if OCR fails
    } finally {
      setIsExtractingText(false);
    }
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setImageFile(files[0]);
    }
  };

  const handlePreviewClick = (x: number, y: number, pageWidth: number, pageHeight: number) => {
    if (editMode === "text") {
      setTextPosition({ x, y: pageHeight - y });
    } else if (editMode === "image" && imageFile) {
      setImagePosition({ x, y: pageHeight - y });
    } else if (editMode === "shape") {
      if (!isDrawing) {
        setShapeStart({ x, y: pageHeight - y });
        setShapeEnd({ x, y: pageHeight - y });
        setIsDrawing(true);
      } else {
        setShapeEnd({ x, y: pageHeight - y });
        setIsDrawing(false);
      }
    }
  };

  const handlePreviewMove = (x: number, y: number, pageWidth: number, pageHeight: number) => {
    if (editMode === "shape" && isDrawing && shapeStart) {
      setShapeEnd({ x, y: pageHeight - y });
    }
  };

  const handleApplyEditedText = async () => {
    if (!file || !editedText || typeof window === "undefined") return;

    try {
      // Use the existing getPdfJs function to avoid build issues
      const { getPdfJs } = await import("@/lib/ocr-utils");
      const pdfjsLib = await getPdfJs();
      if (!pdfjsLib) {
        throw new Error("Failed to load PDF.js");
      }
      
      const { PDFDocument } = await import("pdf-lib");
      
      const arrayBuffer = await file.arrayBuffer();
      
      // Load the ORIGINAL PDF with pdf-lib (we'll modify it in place)
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      
      // Also load with PDF.js for rendering
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;

      // Parse the edited text by page markers
      const pageTexts = editedText.split(/--- Page \d+ ---/);

      // Process each page - REPLACE the page content entirely
      for (let i = 1; i <= totalPages; i++) {
        const pdfjsPage = await pdf.getPage(i);
        const pdfLibPage = pages[i - 1]; // pdf-lib uses 0-based indexing
        
        // Get the original page size
        const originalViewport = pdfjsPage.getViewport({ scale: 1.0 });
        const pageWidth = originalViewport.width;
        const pageHeight = originalViewport.height;
        
        // Use scale 2.0 for rendering quality
        const renderViewport = pdfjsPage.getViewport({ scale: 2.0 });
        const scaleFactor = 2.0;
        
        // Render page to canvas
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) continue;

        canvas.width = renderViewport.width;
        canvas.height = renderViewport.height;

        // Fill white background first
        context.fillStyle = "white";
        context.fillRect(0, 0, canvas.width, canvas.height);

        const renderContext = {
          canvasContext: context,
          viewport: renderViewport,
        };

        await pdfjsPage.render(renderContext).promise;

        // Get the edited text for this page
        const pageText = pageTexts[i]?.trim() || "";
        
        // If there's edited text, overlay it on the canvas
        if (pageText) {
          try {
            // Get original text positions
            const textContent = await pdfjsPage.getTextContent();
            const textItems = textContent.items as any[];
            
            // Build complete original text for comparison
            const originalTextFull = textItems.map((item: any) => item.str || "").join("").trim();
            const editedTextFull = pageText.replace(/\n/g, " ").replace(/\r/g, " ").replace(/\s+/g, " ").trim();
            
            // Cover ALL text areas thoroughly with white rectangles
            context.fillStyle = "white";
            for (const item of textItems) {
              if (item.str && item.transform) {
                const transform = item.transform;
                const pdfX = transform[4];
                const pdfY = transform[5];
                const canvasX = pdfX * scaleFactor;
                const canvasY = renderViewport.height - (pdfY * scaleFactor);
                
                const fontSize = (item.height || (transform[0] || 12)) * scaleFactor;
                const width = (item.width || (item.str.length * fontSize * 0.7)) * scaleFactor;
                const height = fontSize * 1.5;
                
                // Cover with generous margins
                context.fillRect(canvasX - 8, canvasY - height - 8, width + 16, height + 16);
              }
            }
            
            // Render edited text at the correct positions
            // Use a sequential mapping that preserves positions but applies changes
            context.fillStyle = "black";
            context.textBaseline = "bottom";
            context.textAlign = "left";
            
            // Build sequential character mapping
            // The key: map each text item to its position, then find corresponding edited text
            let originalCharIndex = 0;
            let editedCharIndex = 0;
            
            // Create a simple sequential mapping
            for (const item of textItems) {
              if (!item.str || !item.transform) continue;
              
              const transform = item.transform;
              const pdfX = transform[4];
              const pdfY = transform[5];
              const canvasX = pdfX * scaleFactor;
              const canvasY = renderViewport.height - (pdfY * scaleFactor);
              
              const fontSize = (item.height || (transform[0] || 12)) * scaleFactor;
              const itemText = item.str;
              const itemLength = itemText.length;
              
              // Find corresponding text in edited version
              let textToDraw = itemText; // Default to original
              
              // Check if we can map this item
              if (originalCharIndex < originalTextFull.length && editedCharIndex < editedTextFull.length) {
                // Get the segment from original that this item represents
                const origSegment = originalTextFull.substring(
                  originalCharIndex, 
                  Math.min(originalCharIndex + itemLength, originalTextFull.length)
                );
                
                // If this segment matches the item (or is close), use edited version
                if (origSegment === itemText || 
                    origSegment.toLowerCase() === itemText.toLowerCase() ||
                    origSegment.trim() === itemText.trim()) {
                  // Take corresponding segment from edited text
                  const editSegment = editedTextFull.substring(
                    editedCharIndex,
                    Math.min(editedCharIndex + itemLength, editedTextFull.length)
                  );
                  
                  if (editSegment.length > 0) {
                    textToDraw = editSegment;
                    editedCharIndex += editSegment.length;
                  } else {
                    // Edited text is shorter - might have been deleted
                    // Skip this item (don't draw anything, or draw empty)
                    textToDraw = ""; // Don't draw deleted text
                  }
                  originalCharIndex += itemLength;
                } else {
                  // Try to find this item in the original text
                  const foundIndex = originalTextFull.indexOf(itemText, originalCharIndex);
                  if (foundIndex === originalCharIndex) {
                    // Found at expected position
                    const editSegment = editedTextFull.substring(
                      editedCharIndex,
                      Math.min(editedCharIndex + itemLength, editedTextFull.length)
                    );
                    if (editSegment.length > 0) {
                      textToDraw = editSegment;
                      editedCharIndex += editSegment.length;
                    } else {
                      textToDraw = ""; // Deleted
                    }
                    originalCharIndex += itemLength;
                  } else if (foundIndex > originalCharIndex) {
                    // Found later - there was text inserted before this
                    // Advance edited index by the amount of inserted text
                    const insertedLength = foundIndex - originalCharIndex;
                    editedCharIndex += insertedLength;
                    
                    // Now get the edited segment
                    const editSegment = editedTextFull.substring(
                      editedCharIndex,
                      Math.min(editedCharIndex + itemLength, editedTextFull.length)
                    );
                    if (editSegment.length > 0) {
                      textToDraw = editSegment;
                      editedCharIndex += editSegment.length;
                    }
                    originalCharIndex = foundIndex + itemLength;
                  } else {
                    // Not found - might be new text or changed
                    // Try to get text from edited version
                    if (editedCharIndex < editedTextFull.length) {
                      const editSegment = editedTextFull.substring(
                        editedCharIndex,
                        Math.min(editedCharIndex + itemLength, editedTextFull.length)
                      );
                      if (editSegment.length > 0) {
                        textToDraw = editSegment;
                        editedCharIndex += editSegment.length;
                      }
                    }
                    originalCharIndex += itemLength;
                  }
                }
              }
              
              // Only draw if we have text (skip deleted text)
              if (textToDraw.length > 0) {
                context.font = `${fontSize}px serif`;
                context.fillText(textToDraw, canvasX, canvasY);
              }
            }
          } catch (e) {
            console.warn("Could not overlay text on canvas", e);
          }
        }

        // Convert canvas to image
        const imageData = canvas.toDataURL("image/png");
        const imageBytes = await fetch(imageData).then(res => res.arrayBuffer());
        
        // Embed the image
        const pdfImage = await pdfDoc.embedPng(imageBytes);
        
        // REMOVE all existing content from the page and replace with the image
        // This ensures we're not layering on top of old content
        const { rgb } = await import("pdf-lib");
        const { width, height } = pdfLibPage.getSize();
        
        // Clear the page by drawing a white rectangle covering the entire page
        // This removes all existing content
        pdfLibPage.drawRectangle({
          x: 0,
          y: 0,
          width: width,
          height: height,
          color: rgb(1, 1, 1), // White
        });
        
        // Draw the new image (which already has all edits) to completely replace the page
        pdfLibPage.drawImage(pdfImage, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
        });
      }

      // Save the modified PDF
      const pdfBytes = await pdfDoc.save();
      const newBlob = new Blob([pdfBytes], { type: "application/pdf" });
      
      // Force a complete refresh by creating new file and blob
      setPdfBlob(newBlob);
      const newFile = new File([newBlob], file.name.replace(/\.pdf$/i, "_edited.pdf"), { type: "application/pdf" });
      setFile(newFile);
      setExtractedText(editedText);
    } catch (error) {
      console.error("Error applying text:", error);
      alert("Failed to apply text changes: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleAddText = async () => {
    if (!file || !textContent || !textPosition) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const page = pages[currentPage - 1];

      const colorMatch = textColor.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
      const color = colorMatch
        ? rgb(
            parseInt(colorMatch[1], 16) / 255,
            parseInt(colorMatch[2], 16) / 255,
            parseInt(colorMatch[3], 16) / 255
          )
        : rgb(0, 0, 0);

      page.drawText(textContent, {
        x: textPosition.x,
        y: textPosition.y,
        size: textSize,
        color: color,
      });

      const pdfBytes = await pdfDoc.save();
      const newBlob = new Blob([pdfBytes], { type: "application/pdf" });
      setPdfBlob(newBlob);
      setTextContent("");
      setTextPosition(null);
    } catch (error) {
      console.error("Error adding text:", error);
    }
  };

  const handleAddImage = async () => {
    if (!file || !imageFile || !imagePosition) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const page = pages[currentPage - 1];

      const imageArrayBuffer = await imageFile.arrayBuffer();
      let image;

      if (imageFile.type === "image/jpeg" || imageFile.type === "image/jpg") {
        image = await pdfDoc.embedJpg(imageArrayBuffer);
      } else if (imageFile.type === "image/png") {
        image = await pdfDoc.embedPng(imageArrayBuffer);
      } else {
        throw new Error("Unsupported image format. Please use JPG or PNG.");
      }

      page.drawImage(image, {
        x: imagePosition.x,
        y: imagePosition.y - imageSize.height,
        width: imageSize.width,
        height: imageSize.height,
      });

      const pdfBytes = await pdfDoc.save();
      const newBlob = new Blob([pdfBytes], { type: "application/pdf" });
      setPdfBlob(newBlob);
      setImageFile(null);
      setImagePosition(null);
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    } catch (error) {
      console.error("Error adding image:", error);
      alert("Error adding image. Please make sure it's a valid JPG or PNG file.");
    }
  };

  const handleAddShape = async () => {
    if (!file || !shapeStart || !shapeEnd) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const page = pages[currentPage - 1];

      const colorMatch = shapeColor.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
      const color = colorMatch
        ? rgb(
            parseInt(colorMatch[1], 16) / 255,
            parseInt(colorMatch[2], 16) / 255,
            parseInt(colorMatch[3], 16) / 255
          )
        : rgb(0, 0, 0);

      const x = Math.min(shapeStart.x, shapeEnd.x);
      const y = Math.min(shapeStart.y, shapeEnd.y);
      const width = Math.abs(shapeEnd.x - shapeStart.x);
      const height = Math.abs(shapeEnd.y - shapeStart.y);

      if (shapeType === "rectangle") {
        page.drawRectangle({
          x: x,
          y: y,
          width: width,
          height: height,
          borderColor: color,
          borderWidth: shapeStrokeWidth,
        });
      } else if (shapeType === "circle") {
        const centerX = (shapeStart.x + shapeEnd.x) / 2;
        const centerY = (shapeStart.y + shapeEnd.y) / 2;
        const radius = Math.sqrt(width * width + height * height) / 2;
        
        const segments = 64;
        const points: { x: number; y: number }[] = [];
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * 2 * Math.PI;
          points.push({
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
          });
        }
        
        for (let i = 0; i < points.length - 1; i++) {
          page.drawLine({
            start: points[i],
            end: points[i + 1],
            thickness: shapeStrokeWidth,
            color: color,
          });
        }
      } else if (shapeType === "line") {
        page.drawLine({
          start: shapeStart,
          end: shapeEnd,
          thickness: shapeStrokeWidth,
          color: color,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const newBlob = new Blob([pdfBytes], { type: "application/pdf" });
      setPdfBlob(newBlob);
      setShapeStart(null);
      setShapeEnd(null);
      setIsDrawing(false);
    } catch (error) {
      console.error("Error adding shape:", error);
    }
  };

  const handleReorderPages = async () => {
    if (!file || pageOrder.length === 0) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      
      // Create new PDF with reordered pages
      const newPdfDoc = await PDFDocument.create();
      
      // Copy pages in the new order
      for (const pageIndex of pageOrder) {
        const [copiedPage] = await newPdfDoc.copyPages(pdfDoc, [pageIndex - 1]);
        newPdfDoc.addPage(copiedPage);
      }
      
      const pdfBytes = await newPdfDoc.save();
      const newBlob = new Blob([pdfBytes], { type: "application/pdf" });
      setPdfBlob(newBlob);
      setFile(new File([pdfBytes], file.name, { type: "application/pdf" }));
      setShowReorder(false);
      
      // Reset page order to reflect new order
      setPageOrder(Array.from({ length: pageOrder.length }, (_, i) => i + 1));
      setCurrentPage(1);
    } catch (error) {
      console.error("Error reordering pages:", error);
      alert("Failed to reorder pages: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleDragStart = (pageIndex: number) => {
    setDraggedPage(pageIndex);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedPage === null || draggedPage === targetIndex) return;
    
    const newOrder = [...pageOrder];
    const draggedItem = newOrder[draggedPage];
    newOrder.splice(draggedPage, 1);
    newOrder.splice(targetIndex, 0, draggedItem);
    setPageOrder(newOrder);
    setDraggedPage(targetIndex);
  };

  const handleDragEnd = () => {
    setDraggedPage(null);
  };

  const handleDownload = async () => {
    if (!pdfBlob) return;
    
    // If pages were reordered, apply the reordering before download
    if (pageOrder.length > 0 && pageOrder.some((page, index) => page !== index + 1)) {
      await handleReorderPages();
      // Wait a bit for state to update
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file?.name.replace(/\.pdf$/i, "_edited.pdf") || "edited.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Layout
      title="Edit PDF"
      description="Add text, images, shapes, and edit existing text"
      showBack
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {!file ? (
          <FileUpload
            accept={{ "application/pdf": [".pdf"] }}
            maxSize={100 * 1024 * 1024}
            onFile={handleFileSelect}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Preview Panel - Takes 2 columns */}
            <div className="lg:col-span-2 space-y-4">
              {/* OCR Status Banner */}
              {extractedText && !isExtractingText && (
                <div className="p-3 bg-green-50 border-2 border-green-200 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-green-600 font-semibold">✓</span>
                      <p className="text-sm font-semibold text-green-800">
                        Text extracted successfully! Click on any text in the preview to edit it directly.
                      </p>
                    </div>
                    <button
                      onClick={handleApplyEditedText}
                      disabled={!editedText || editedText === extractedText}
                      className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Apply Changes
                    </button>
                  </div>
                </div>
              )}
              
              <div className="relative">
                {/* Use EditablePDFPreview when text is extracted, otherwise use regular preview */}
                {extractedText && !isExtractingText ? (
                  <EditablePDFPreview
                    file={pdfBlob}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                    extractedText={extractedText}
                    editedText={editedText}
                    onTextChange={(text) => {
                      setEditedText(text);
                    }}
                    className="w-full"
                  />
                ) : (
                  <PDFPreview
                    file={pdfBlob}
                    onPageChange={setCurrentPage}
                    onClick={handlePreviewClick}
                    onMove={handlePreviewMove}
                    showClickable={editMode !== null}
                    className="w-full"
                  />
                )}
                
              </div>
              
              {/* OCR Progress */}
              {isExtractingText && (
                <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <ProgressIndicator progress={ocrProgress} status={ocrStatus} />
                </div>
              )}

              {textPosition && (
                <div className="p-4 bg-primary-lighter border-2 border-primary rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Text Position Set</p>
                      <p className="text-xs text-gray-600 mt-1">
                        X: {Math.round(textPosition.x)}, Y: {Math.round(textPosition.y)}
                      </p>
                    </div>
                    <button
                      onClick={() => setTextPosition(null)}
                      className="p-1 hover:bg-primary/20 rounded transition-colors"
                      aria-label="Clear position"
                    >
                      <X className="h-4 w-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              )}
              {imagePosition && (
                <div className="p-4 bg-primary-lighter border-2 border-primary rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Image Position Set</p>
                      <p className="text-xs text-gray-600 mt-1">
                        X: {Math.round(imagePosition.x)}, Y: {Math.round(imagePosition.y)}
                      </p>
                    </div>
                    <button
                      onClick={() => setImagePosition(null)}
                      className="p-1 hover:bg-primary/20 rounded transition-colors"
                      aria-label="Clear position"
                    >
                      <X className="h-4 w-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              )}
              {shapeStart && shapeEnd && (
                <div className="p-4 bg-primary-lighter border-2 border-primary rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {isDrawing ? "Drawing..." : "Shape Ready"}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {shapeType.charAt(0).toUpperCase() + shapeType.slice(1)}: {Math.round(Math.abs(shapeEnd.x - shapeStart.x))} × {Math.round(Math.abs(shapeEnd.y - shapeStart.y))}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setShapeStart(null);
                        setShapeEnd(null);
                        setIsDrawing(false);
                      }}
                      className="p-1 hover:bg-primary/20 rounded transition-colors"
                      aria-label="Clear shape"
                    >
                      <X className="h-4 w-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Edit Controls Panel - Takes 1 column */}
            <div className="space-y-6">
              {/* Editable Text Panel - Always visible when file is loaded */}
              {file && (
                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-800">
                      {extractedText ? "Edit PDF Text (OCR)" : "PDF Text Editor"}
                    </h3>
                    {!isExtractingText && !extractedText && (
                      <button
                        onClick={handleAutoExtractText}
                        className="px-3 py-1 bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        Run OCR
                      </button>
                    )}
                    {extractedText && (
                      <button
                        onClick={() => {
                          setExtractedText("");
                          setEditedText("");
                          setHasAttemptedOCR(false);
                        }}
                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                        aria-label="Clear text"
                      >
                        <X className="h-4 w-4 text-gray-600" />
                      </button>
                    )}
                  </div>
                  
                  {/* OCR Error Message */}
                  {ocrError && !isExtractingText && (
                    <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">{ocrError}</p>
                    </div>
                  )}

                  {/* Text Editor - Always visible, like notepad */}
                  <textarea
                    value={editedText}
                    onChange={(e) => setEditedText(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary font-mono text-sm min-h-[300px] max-h-[500px] overflow-y-auto resize-y"
                    placeholder={isExtractingText ? "Extracting text from PDF..." : extractedText ? "Edit the extracted text here..." : "Click 'Run OCR' to extract text from your PDF, or type text manually to add to the PDF."}
                    disabled={isExtractingText}
                  />
                  
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-4">
                      <p className="text-xs text-gray-500">
                        {editedText.length} characters
                        {extractedText && editedText !== extractedText && (
                          <span className="ml-2 text-primary font-semibold">(modified)</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {extractedText && (
                        <button
                          onClick={() => {
                            setEditedText(extractedText);
                          }}
                          disabled={editedText === extractedText}
                          className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Reset
                        </button>
                      )}
                      <button
                        onClick={handleApplyEditedText}
                        disabled={!editedText || editedText === extractedText || isExtractingText}
                        className="px-4 py-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        Apply to PDF
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Page Reorder Section */}
              {totalPages > 1 && (
                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-800">
                      Reorder Pages
                    </h3>
                    <button
                      onClick={() => setShowReorder(!showReorder)}
                      className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-xl transition-colors"
                    >
                      {showReorder ? "Hide" : "Reorder"}
                    </button>
                  </div>
                  
                  {showReorder && (
                    <div className="space-y-4">
                      <p className="text-sm text-gray-600">
                        Drag and drop pages to reorder them. Click "Apply Reorder" to save changes.
                      </p>
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3 max-h-96 overflow-y-auto p-2 border border-gray-200 rounded-xl bg-gray-50">
                        {pageOrder.map((pageNum, index) => (
                          <div
                            key={`${pageNum}-${index}`}
                            draggable
                            onDragStart={() => handleDragStart(index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDragEnd={handleDragEnd}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`p-2 border-2 rounded-xl cursor-move transition-all bg-white ${
                              currentPage === pageNum
                                ? "border-primary bg-primary-lighter shadow-md"
                                : draggedPage === index
                                ? "border-primary-dark bg-primary-lighter opacity-50"
                                : "border-gray-200 hover:border-primary hover:shadow-sm"
                            }`}
                          >
                            <div className="text-center">
                              <div className="w-full h-20 bg-gray-100 rounded-lg mb-1 flex items-center justify-center text-xs text-gray-600 font-semibold">
                                {pageNum}
                              </div>
                              <span className="text-xs font-medium text-gray-700">Position {index + 1}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setPageOrder(Array.from({ length: totalPages }, (_, i) => i + 1));
                          }}
                          className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors"
                        >
                          Reset
                        </button>
                        <button
                          onClick={handleReorderPages}
                          className="flex-1 px-4 py-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors"
                        >
                          Apply Reorder
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Edit Mode Selection */}
              <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-800 mb-4">
                  Edit Tools
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => {
                      setEditMode(editMode === "text" ? null : "text");
                      setTextPosition(null);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      editMode === "text"
                        ? "border-primary bg-primary-lighter"
                        : "border-gray-200 hover:border-primary"
                    }`}
                  >
                    <Type className="h-6 w-6 mx-auto mb-2 text-primary" />
                    <span className="text-xs font-semibold text-gray-800">
                      Text
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setEditMode(editMode === "image" ? null : "image");
                      setImagePosition(null);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      editMode === "image"
                        ? "border-primary bg-primary-lighter"
                        : "border-gray-200 hover:border-primary"
                    }`}
                  >
                    <ImageIcon className="h-6 w-6 mx-auto mb-2 text-primary" />
                    <span className="text-xs font-semibold text-gray-800">
                      Image
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setEditMode(editMode === "shape" ? null : "shape");
                      setShapeStart(null);
                      setShapeEnd(null);
                      setIsDrawing(false);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      editMode === "shape"
                        ? "border-primary bg-primary-lighter"
                        : "border-gray-200 hover:border-primary"
                    }`}
                  >
                    <Square className="h-6 w-6 mx-auto mb-2 text-primary" />
                    <span className="text-xs font-semibold text-gray-800">
                      Shape
                    </span>
                  </button>
                </div>
              </div>

              {/* Text Editor */}
              {editMode === "text" && (
                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">
                    Add Text
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Text Content
                      </label>
                      <textarea
                        value={textContent}
                        onChange={(e) => setTextContent(e.target.value)}
                        placeholder="Enter text to add..."
                        className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                        rows={4}
                      />
                    </div>

                    {!textPosition && (
                      <div className="p-4 bg-primary-lighter border-2 border-primary rounded-xl">
                        <p className="text-sm text-gray-700 text-center">
                          👆 Click on the PDF preview to set text position
                        </p>
                      </div>
                    )}

                    {textPosition && (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Font Size
                            </label>
                            <input
                              type="number"
                              min="8"
                              max="72"
                              value={textSize}
                              onChange={(e) => setTextSize(parseInt(e.target.value) || 12)}
                              className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Color
                            </label>
                            <input
                              type="color"
                              value={textColor}
                              onChange={(e) => setTextColor(e.target.value)}
                              className="w-full h-10 border-2 border-gray-200 rounded-xl cursor-pointer"
                            />
                          </div>
                        </div>
                        <button
                          onClick={handleAddText}
                          disabled={!textContent}
                          className="w-full px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Add Text to PDF
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Image Editor */}
              {editMode === "image" && (
                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">
                    Add Image
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Image
                      </label>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/jpg,image/png"
                        onChange={handleImageFileSelect}
                        className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                      {imageFile && (
                        <p className="text-xs text-gray-600 mt-2">
                          Selected: {imageFile.name}
                        </p>
                      )}
                    </div>

                    {imageFile && (
                      <>
                        {!imagePosition && (
                          <div className="p-4 bg-primary-lighter border-2 border-primary rounded-xl">
                            <p className="text-sm text-gray-700 text-center">
                              👆 Click on the PDF preview to set image position
                            </p>
                          </div>
                        )}

                        {imagePosition && (
                          <>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Width
                                </label>
                                <input
                                  type="number"
                                  min="10"
                                  max="500"
                                  value={imageSize.width}
                                  onChange={(e) =>
                                    setImageSize({
                                      ...imageSize,
                                      width: parseInt(e.target.value) || 100,
                                    })
                                  }
                                  className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Height
                                </label>
                                <input
                                  type="number"
                                  min="10"
                                  max="500"
                                  value={imageSize.height}
                                  onChange={(e) =>
                                    setImageSize({
                                      ...imageSize,
                                      height: parseInt(e.target.value) || 100,
                                    })
                                  }
                                  className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                                />
                              </div>
                            </div>
                            <button
                              onClick={handleAddImage}
                              className="w-full px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors"
                            >
                              Add Image to PDF
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Shape Editor */}
              {editMode === "shape" && (
                <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">
                    Add Shape
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Shape Type
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => {
                            setShapeType("rectangle");
                            setShapeStart(null);
                            setShapeEnd(null);
                            setIsDrawing(false);
                          }}
                          className={`p-3 rounded-xl border-2 transition-all ${
                            shapeType === "rectangle"
                              ? "border-primary bg-primary-lighter"
                              : "border-gray-200 hover:border-primary"
                          }`}
                        >
                          <Square className="h-5 w-5 mx-auto text-primary" />
                          <span className="text-xs mt-1 block text-gray-700">Rectangle</span>
                        </button>
                        <button
                          onClick={() => {
                            setShapeType("circle");
                            setShapeStart(null);
                            setShapeEnd(null);
                            setIsDrawing(false);
                          }}
                          className={`p-3 rounded-xl border-2 transition-all ${
                            shapeType === "circle"
                              ? "border-primary bg-primary-lighter"
                              : "border-gray-200 hover:border-primary"
                          }`}
                        >
                          <Circle className="h-5 w-5 mx-auto text-primary" />
                          <span className="text-xs mt-1 block text-gray-700">Circle</span>
                        </button>
                        <button
                          onClick={() => {
                            setShapeType("line");
                            setShapeStart(null);
                            setShapeEnd(null);
                            setIsDrawing(false);
                          }}
                          className={`p-3 rounded-xl border-2 transition-all ${
                            shapeType === "line"
                              ? "border-primary bg-primary-lighter"
                              : "border-gray-200 hover:border-primary"
                          }`}
                        >
                          <Minus className="h-5 w-5 mx-auto text-primary" />
                          <span className="text-xs mt-1 block text-gray-700">Line</span>
                        </button>
                      </div>
                    </div>

                    {!shapeStart && (
                      <div className="p-4 bg-primary-lighter border-2 border-primary rounded-xl">
                        <p className="text-sm text-gray-700 text-center">
                          👆 Click on the PDF to start drawing {shapeType}
                        </p>
                      </div>
                    )}

                    {shapeStart && (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Color
                            </label>
                            <input
                              type="color"
                              value={shapeColor}
                              onChange={(e) => setShapeColor(e.target.value)}
                              className="w-full h-10 border-2 border-gray-200 rounded-xl cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Stroke Width
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="10"
                              value={shapeStrokeWidth}
                              onChange={(e) =>
                                setShapeStrokeWidth(parseInt(e.target.value) || 2)
                              }
                              className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                          </div>
                        </div>
                        {!isDrawing && shapeEnd && (
                          <button
                            onClick={handleAddShape}
                            className="w-full px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors"
                          >
                            Add {shapeType.charAt(0).toUpperCase() + shapeType.slice(1)} to PDF
                          </button>
                        )}
                        {isDrawing && (
                          <p className="text-sm text-gray-600 text-center">
                            Click again to finish drawing
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Download Button */}
              <button
                onClick={handleDownload}
                className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors shadow-md"
              >
                <Download className="h-5 w-5" />
                Download Edited PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
