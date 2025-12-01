"use client";

import { useState, useEffect, useRef } from "react";
import { ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPdfJs } from "@/lib/ocr-utils";

interface EditablePDFPreviewProps {
  file: File | Blob | null;
  className?: string;
  extractedText?: string;
  editedText?: string;
  onTextChange?: (text: string) => void;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

interface TextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  pageNumber: number;
  fontName?: string;
  fontFamily?: string;
}

export function EditablePDFPreview({ 
  file, 
  className,
  extractedText = "",
  editedText = "",
  onTextChange,
  currentPage = 1,
  onPageChange
}: EditablePDFPreviewProps) {
  const [scale, setScale] = useState(1.0);
  const [rotation, setRotation] = useState(0);
  const [textItems, setTextItems] = useState<TextItem[]>([]);
  const [editingItem, setEditingItem] = useState<TextItem | null>(null);
  const [editValue, setEditValue] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load PDF and extract text positions
  useEffect(() => {
    if (!file) {
      setTextItems([]);
      return;
    }

    const loadPDF = async () => {
      try {
        const pdfjsLib = await getPdfJs();
        if (!pdfjsLib) return;

        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        setPageCount(pdf.numPages);

        // Load current page
        const page = await pdf.getPage(currentPage);
        const viewport = page.getViewport({ scale: 1.0 });
        
        // Render page to canvas
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        // Fill white background
        context.fillStyle = "white";
        context.fillRect(0, 0, canvas.width, canvas.height);

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        await page.render(renderContext).promise;

        // Extract text with positions - preserve original order from PDF.js (usually correct reading order)
        const textContent = await page.getTextContent();
        const itemsWithOrder: Array<{ item: TextItem; originalIndex: number }> = [];
        const seenItems = new Map<string, boolean>(); // Track seen items by position+text

        // First pass: collect all items and track their original order
        for (let idx = 0; idx < textContent.items.length; idx++) {
          const item = textContent.items[idx] as any;
          if (!item.str || !item.transform) continue;
          
          const transform = item.transform;
          const x = transform[4];
          const y = viewport.height - transform[5]; // Convert to canvas coordinates
          const fontSize = item.height || (transform[0] || 12);
          const width = item.width || (item.str.length * fontSize * 0.6);
          const height = fontSize;

          // Create a unique key combining position and text to detect exact duplicates
          const roundedX = Math.round(x);
          const roundedY = Math.round(y);
          const itemKey = `${roundedX},${roundedY},${item.str}`;
          
          // Skip exact duplicates (same position and text)
          if (seenItems.has(itemKey)) {
            continue;
          }
          
          // Check for overlapping items at the same position (within 5px tolerance)
          let isDuplicate = false;
          for (const existing of itemsWithOrder) {
            const xDiff = Math.abs(existing.item.x - x);
            const yDiff = Math.abs(existing.item.y - y);
            
            // If items are very close in position, they're likely duplicates
            if (xDiff < 5 && yDiff < height * 0.5) {
              // Check if it's the same text or overlapping
              if (existing.item.text === item.str || 
                  existing.item.text.includes(item.str) || 
                  item.str.includes(existing.item.text)) {
                isDuplicate = true;
                break;
              }
            }
          }
          
          if (!isDuplicate) {
            seenItems.set(itemKey, true);
            
            // Extract font information
            const fontName = item.fontName || "";
            let fontFamily = "serif"; // Default fallback
            
            // Try to determine font family from font name
            if (fontName) {
              const fontLower = fontName.toLowerCase();
              if (fontLower.includes("arial") || fontLower.includes("helvetica") || fontLower.includes("sans")) {
                fontFamily = "Arial, Helvetica, sans-serif";
              } else if (fontLower.includes("times") || fontLower.includes("roman")) {
                fontFamily = "Times New Roman, Times, serif";
              } else if (fontLower.includes("courier") || fontLower.includes("mono")) {
                fontFamily = "Courier New, Courier, monospace";
              } else if (fontLower.includes("calibri")) {
                fontFamily = "Calibri, Arial, sans-serif";
              } else {
                // Try to extract base font name
                const baseFont = fontName.split(/[-_]/)[0];
                fontFamily = `"${baseFont}", serif`;
              }
            }
            
            itemsWithOrder.push({
              item: {
                text: item.str,
                x,
                y,
                width,
                height,
                fontSize,
                pageNumber: currentPage,
                fontName,
                fontFamily,
              },
              originalIndex: idx,
            });
          }
        }
        
        // Sort items to preserve reading order (top to bottom, left to right)
        // But preserve relative order when items are on the same line
        itemsWithOrder.sort((a, b) => {
          const itemA = a.item;
          const itemB = b.item;
          
          // First, sort by Y position (top to bottom) with tolerance for same line
          const lineTolerance = Math.max(itemA.height, itemB.height) * 0.4; // Items within 40% of line height are on same line
          const yDiff = itemA.y - itemB.y;
          
          if (Math.abs(yDiff) > lineTolerance) {
            // Different lines - sort by Y (top to bottom, so smaller Y values come first in canvas coords)
            return yDiff; // Positive means a is below b, so a comes after
          }
          
          // Same line - sort by X (left to right)
          const xDiff = itemA.x - itemB.x;
          if (Math.abs(xDiff) > 2) {
            return xDiff;
          }
          
          // Very close positions - preserve original order from PDF.js
          return a.originalIndex - b.originalIndex;
        });
        
        // Extract just the items in sorted order
        const items = itemsWithOrder.map(entry => entry.item);

        // Cover text areas on canvas with white rectangles so only editable divs show text
        // Also cover underlines and text decorations
        context.fillStyle = "white";
        for (const item of items) {
          // Cover the text area with a white rectangle
          // item.y is already in canvas coordinates (top-down)
          // Use larger padding to cover underlines and decorations
          const padding = 4;
          const underlineHeight = 2; // Extra height to cover underlines
          context.fillRect(
            item.x - padding,
            item.y - item.height - padding - underlineHeight, // Cover area below text for underlines
            item.width + (padding * 2),
            item.height + (padding * 2) + underlineHeight
          );
        }

        // If editedText is provided and has page markers, try to sync with it
        if (editedText) {
          const pageTexts = editedText.split(/--- Page \d+ ---/);
          const pageText = pageTexts[currentPage]?.trim() || "";
          
          if (pageText) {
            // Try to map edited text to items
            const editedWords = pageText.split(/\s+/);
            let wordIndex = 0;
            
            items.forEach((item, idx) => {
              const itemWords = item.text.split(/\s+/);
              if (wordIndex < editedWords.length && itemWords.length > 0) {
                // Try to match and update
                if (itemWords[0] === editedWords[wordIndex] || 
                    wordIndex < editedWords.length) {
                  // Update item text if it changed
                  const newText = editedWords.slice(wordIndex, wordIndex + itemWords.length).join(" ");
                  if (newText && newText !== item.text) {
                    items[idx].text = newText;
                  }
                  wordIndex += itemWords.length;
                }
              }
            });
          }
        }

        setTextItems(items);
      } catch (error) {
        console.error("Error loading PDF:", error);
      }
    };

    loadPDF();
  }, [file, currentPage, editedText]);

  // Focus input when editing starts
  useEffect(() => {
    if (editingItem && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingItem]);

  const zoomIn = () => setScale((prev) => Math.min(prev + 0.2, 3.0));
  const zoomOut = () => setScale((prev) => Math.max(prev - 0.2, 0.5));
  const rotate = () => setRotation((prev) => (prev + 90) % 360);

  const handleTextClick = (item: TextItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingItem(item);
    setEditValue(item.text);
  };

  const handleTextChange = (newText: string) => {
    setEditValue(newText);
  };

  const applyTextChange = () => {
    if (!editingItem) return;
    
    // Update the text item
    const updatedItems = textItems.map(item => 
      item === editingItem ? { ...item, text: editValue } : item
    );
    setTextItems(updatedItems);

    // Update the full edited text by rebuilding from all items
    if (onTextChange) {
      // Rebuild text maintaining page structure
      // Join all text items with spaces to form the page text
      const pageText = updatedItems.map(item => item.text).join(" ");
      
      // If editedText has page markers, preserve them
      if (editedText && editedText.includes("--- Page")) {
        const pageTexts = editedText.split(/--- Page \d+ ---/);
        pageTexts[currentPage] = `\n${pageText}\n`;
        const fullText = pageTexts.map((text, idx) => {
          if (idx === 0) return text;
          return `--- Page ${idx} ---${text}`;
        }).join("");
        onTextChange(fullText);
      } else {
        // Simple case - just update the text
        onTextChange(pageText);
      }
    }
  };

  const handleTextBlur = () => {
    if (editingItem) {
      applyTextChange();
      setEditingItem(null);
    }
  };

  const handleTextKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyTextChange();
      setEditingItem(null);
    } else if (e.key === "Escape") {
      setEditingItem(null);
      setEditValue("");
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
            PDF Preview - Click text to edit
          </span>
          {pageCount > 0 && (
            <span className="px-3 py-1 bg-primary-lighter text-primary text-xs font-medium rounded-lg">
              Page {currentPage} of {pageCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {currentPage && pageCount > 1 && (
            <>
              <button
                onClick={() => onPageChange?.(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg bg-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-200"
              >
                ←
              </button>
              <button
                onClick={() => onPageChange?.(Math.min(pageCount, currentPage + 1))}
                disabled={currentPage === pageCount}
                className="p-2 rounded-lg bg-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-200"
              >
                →
              </button>
            </>
          )}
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

      {/* PDF Viewer with editable text overlays */}
      <div
        ref={containerRef}
        className="flex justify-center p-4 bg-gray-50 overflow-auto max-h-[600px] relative"
      >
        <div
          style={{
            transform: `scale(${scale}) rotate(${rotation}deg)`,
            transformOrigin: "center center",
            transition: "transform 0.3s ease",
            position: "relative",
          }}
        >
          <canvas
            ref={canvasRef}
            className="border border-gray-300 shadow-lg"
            style={{ display: "block" }}
          />
          
          {/* Editable text overlays */}
          {textItems.map((item, index) => {
            const isEditing = editingItem === item;
            
            return (
              <div
                key={index}
                onClick={(e) => handleTextClick(item, e)}
                className="absolute cursor-text hover:bg-blue-100/50 transition-colors rounded px-1"
                style={{
                  left: `${item.x}px`,
                  top: `${item.y - item.height}px`,
                  minWidth: `${Math.max(item.width, 30)}px`,
                  height: `${item.height}px`,
                  fontSize: `${item.fontSize}px`,
                  lineHeight: `${item.height}px`,
                  fontFamily: item.fontFamily || "serif",
                  textDecoration: "none",
                  borderBottom: "none",
                }}
              >
                {isEditing ? (
                  <input
                    ref={inputRef}
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleTextBlur}
                    onKeyDown={handleTextKeyDown}
                    className="w-full h-full px-1 border-2 border-blue-500 rounded bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-300 z-10"
                    style={{
                      fontSize: `${item.fontSize}px`,
                      lineHeight: `${item.height}px`,
                      fontFamily: item.fontFamily || "serif",
                      textDecoration: "none",
                      borderBottom: "none",
                    }}
                  />
                ) : (
                  <span 
                    className="block text-black opacity-90 hover:opacity-100 whitespace-nowrap"
                    style={{
                      fontSize: `${item.fontSize}px`,
                      lineHeight: `${item.height}px`,
                      fontFamily: item.fontFamily || "serif",
                      textDecoration: "none",
                    }}
                  >
                    {item.text}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

