import { createWorker } from "tesseract.js";

// Dynamically import pdfjs to avoid SSR issues
let pdfjs: any = null;

export async function getPdfJs() {
  if (!pdfjs && typeof window !== "undefined") {
    pdfjs = await import("pdfjs-dist");
    const version = pdfjs.version || "3.11.174";
    
    // Try multiple CDN options in order of reliability
    // Use .js extension which is more compatible across browsers
    const workerUrls = [
      `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.js`,
      `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.js`,
      `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.mjs`,
      `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.mjs`,
    ];
    
    // Set the first URL as default
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrls[0];
    
    // Note: We can't easily test worker URLs due to CORS, so we'll rely on
    // the error handling in the calling functions to catch and report issues
  }
  return pdfjs;
}

/**
 * Try to extract text directly from PDF (if it's already searchable)
 */
async function extractTextDirectly(
  pdfData: ArrayBuffer,
  onProgress?: (progress: number, status: string) => void
): Promise<string> {
  try {
    const pdfjsLib = await getPdfJs();
    if (!pdfjsLib) return "";

    // Try to load the document, but catch worker errors specifically
    let loadingTask;
    try {
      loadingTask = pdfjsLib.getDocument({ data: pdfData });
    } catch (workerError: any) {
      // If worker setup fails, throw a more helpful error
      const errorMsg = workerError?.message || String(workerError);
      if (errorMsg.includes("worker") || errorMsg.includes("Cannot load script")) {
        throw new Error(`PDF.js worker failed to load. Please check your internet connection. Error: ${errorMsg}`);
      }
      throw workerError;
    }
    
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;

    let allText = "";

    for (let i = 1; i <= totalPages; i++) {
      onProgress?.(Math.round((i / totalPages) * 50), `Extracting text from page ${i}...`);
      
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(" ")
        .trim();

      if (pageText) {
        allText += `--- Page ${i} ---\n${pageText}\n\n`;
      }
    }

    return allText.trim();
  } catch (error) {
    console.warn("Direct text extraction failed:", error);
    // Re-throw with a clearer message if it's a worker error
    if (error instanceof Error) {
      if (error.message.includes("worker") || error.message.includes("Cannot load script")) {
        throw new Error(`PDF.js worker failed to load. Please check your internet connection. Error: ${error.message}`);
      }
      // Re-throw other errors so they can be handled upstream
      throw error;
    }
    return "";
  }
}

/**
 * Render a PDF page to canvas using pdf.js for OCR
 */
async function renderPDFPageToCanvas(
  pdfData: ArrayBuffer,
  pageNumber: number,
  scale: number = 3 // Higher scale for better OCR accuracy
): Promise<HTMLCanvasElement | null> {
  try {
    const pdfjsLib = await getPdfJs();
    if (!pdfjsLib) return null;

    let loadingTask;
    try {
      loadingTask = pdfjsLib.getDocument({ data: pdfData });
    } catch (workerError: any) {
      const errorMsg = workerError?.message || String(workerError);
      if (errorMsg.includes("worker") || errorMsg.includes("Cannot load script")) {
        throw new Error(`PDF.js worker failed to load. Please check your internet connection. Error: ${errorMsg}`);
      }
      throw workerError;
    }
    
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(pageNumber);

    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) return null;

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    // Fill white background (important for OCR)
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;

    return canvas;
  } catch (error) {
    console.error("Error rendering PDF page:", error);
    // Re-throw worker errors with clearer messages
    if (error instanceof Error && error.message.includes("worker")) {
      throw new Error(`PDF.js worker error: ${error.message}`);
    }
    return null;
  }
}

/**
 * Extract text from PDF using OCR (hybrid approach: try direct extraction first, then OCR)
 */
export async function extractTextFromPDF(
  file: File,
  onProgress?: (progress: number, status: string) => void
): Promise<string> {
  onProgress?.(0, "Analyzing PDF...");

  try {
    const arrayBuffer = await file.arrayBuffer();
    
    // Step 1: Try direct text extraction first (faster, works for searchable PDFs)
    onProgress?.(5, "Attempting direct text extraction...");
    const directText = await extractTextDirectly(arrayBuffer, (prog, stat) => {
      onProgress?.(5 + prog * 0.4, stat);
    });

    // If we got substantial text, return it
    if (directText && directText.length > 10) {
      onProgress?.(100, "Text extracted successfully!");
      return directText;
    }

    // Step 2: If direct extraction failed or returned little text, use OCR
    onProgress?.(50, "Direct extraction found little text. Using OCR...");
    
    let worker: any = null;
    try {
      // Try to create Tesseract worker with timeout
      const workerPromise = createWorker("eng");
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("OCR worker initialization timeout")), 30000)
      );
      
      worker = await Promise.race([workerPromise, timeoutPromise]) as any;
      onProgress?.(55, "OCR engine ready");
    } catch (workerError: any) {
      const errorMsg = workerError?.message || String(workerError);
      throw new Error(`Failed to initialize OCR engine: ${errorMsg}. Please check your internet connection and try again.`);
    }

    try {
      const pdfjsLib = await getPdfJs();
      if (!pdfjsLib) {
        throw new Error("Failed to load PDF.js");
      }

      let loadingTask;
      try {
        loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      } catch (workerError: any) {
        const errorMsg = workerError?.message || String(workerError);
        if (errorMsg.includes("worker") || errorMsg.includes("Cannot load script")) {
          throw new Error(`PDF.js worker failed to load. Please check your internet connection. Error: ${errorMsg}`);
        }
        throw workerError;
      }
      
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;

      onProgress?.(60, `Running OCR on ${totalPages} page(s)...`);

      let allText = directText || ""; // Keep any text from direct extraction
      let pagesWithText = 0;

      // Process each page with OCR
      for (let i = 1; i <= totalPages; i++) {
        const pageProgress = 60 + ((i / totalPages) * 35);
        onProgress?.(pageProgress, `OCR processing page ${i} of ${totalPages}...`);

        try {
          // Render page to canvas with timeout
          const canvasPromise = renderPDFPageToCanvas(arrayBuffer, i, 3);
          const timeoutPromise = new Promise<null>((_, reject) => 
            setTimeout(() => reject(new Error(`Page ${i} processing timeout`)), 60000)
          );
          
          const canvas = await Promise.race([canvasPromise, timeoutPromise]);
          
          if (canvas) {
            // Pass canvas directly to Tesseract - most reliable method
            const recognizePromise = worker.recognize(canvas);
            const recognizeTimeout = new Promise((_, reject) => 
              setTimeout(() => reject(new Error(`Page ${i} OCR timeout`)), 120000)
            );
            
            const { data } = await Promise.race([recognizePromise, recognizeTimeout]) as any;

            if (data.text.trim()) {
              const pageText = `--- Page ${i} ---\n${data.text}\n\n`;
              allText += pageText;
              pagesWithText++;
            }
          }
        } catch (error) {
          console.warn(`Could not extract text from page ${i}:`, error);
          // Continue with other pages even if one fails
        }
      }

      if (worker) {
        await worker.terminate();
      }
      
      onProgress?.(100, pagesWithText > 0 ? "OCR complete!" : "OCR completed but no text found.");

      return allText.trim() || "No text could be extracted from this PDF.";
    } catch (ocrError) {
      if (worker) {
        try {
          await worker.terminate();
        } catch (e) {
          // Ignore termination errors
        }
      }
      throw ocrError;
    }
  } catch (error) {
    console.error("Text extraction error:", error);
    throw error;
  }
}

/**
 * Create a searchable PDF with OCR text layers
 */
export async function performOCR(
  file: File,
  onProgress?: (progress: number, status: string) => void
): Promise<Blob> {
  onProgress?.(0, "Starting OCR...");
  
  try {
    // Extract text first
    const extractedText = await extractTextFromPDF(file, (prog, stat) => {
      // Scale progress to 0-90% for extraction
      onProgress?.(prog * 0.9, stat);
    });
    
    if (!extractedText || extractedText === "No text could be extracted from this PDF.") {
      throw new Error("Could not extract text from PDF");
    }
    
    onProgress?.(95, "Creating searchable PDF...");
    
    // Create a new PDF with the extracted text as searchable layers
    const { PDFDocument, rgb } = await import("pdf-lib");
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    const pages = pdfDoc.getPages();
    
    // Add extracted text as invisible text layers (makes PDF searchable)
    // Split text by page markers
    // Note: First element is empty (text before first marker), so we use index + 1
    const pageTexts = extractedText.split(/--- Page \d+ ---/);
    
    pages.forEach((page, index) => {
      // index + 1 because split creates empty first element before "--- Page 1 ---"
      const pageText = pageTexts[index + 1]?.trim() || "";
      if (pageText) {
        // Add text as invisible layer at very small size (makes it searchable but not visible)
        // We'll add it at position 0,0 with size 1 to make it searchable
        const lines = pageText.split("\n").filter(line => line.trim());
        lines.forEach((line, lineIndex) => {
          try {
            // Ensure Y coordinate is valid (not negative)
            const yPos = Math.max(0, page.getHeight() - (lineIndex * 1));
            
            // Only add non-empty lines and limit line length to avoid issues
            if (line.trim() && line.length < 1000) {
              page.drawText(line.substring(0, 1000), {
                x: 0,
                y: yPos,
                size: 1,
                color: rgb(1, 1, 1), // White (invisible on white background)
                opacity: 0.01, // Nearly invisible but still searchable
              });
            }
          } catch (err) {
            // Skip lines that cause errors but log for debugging
            console.warn(`Could not add text line ${lineIndex} to page ${index + 1}:`, err);
          }
        });
      }
    });
    
    onProgress?.(100, "OCR complete!");
    
    const pdfBytes = await pdfDoc.save();
    // pdf-lib's save() returns Uint8Array, convert to ArrayBuffer for Blob
    const buffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    ) as ArrayBuffer;
    return new Blob([buffer], { type: "application/pdf" });
  } catch (error) {
    console.error("OCR PDF creation error:", error);
    
    // Provide more specific error messages
    if (error instanceof Error) {
      throw new Error(`OCR failed: ${error.message}`);
    } else if (typeof error === "string") {
      throw new Error(`OCR failed: ${error}`);
    } else {
      throw new Error("OCR failed: Could not create searchable PDF. Please check the console for details.");
    }
  }
}
