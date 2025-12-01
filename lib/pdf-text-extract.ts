// Dynamically import pdfjs to avoid SSR issues
let pdfjs: any = null;

async function getPdfJs() {
  if (!pdfjs && typeof window !== "undefined") {
    pdfjs = await import("pdfjs-dist");
    const version = pdfjs.version || "3.11.174";
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.js`;
  }
  return pdfjs;
}

export interface TextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
}

export interface PageTextData {
  pageNumber: number;
  items: TextItem[];
  fullText: string;
}

/**
 * Extract text with positions from PDF using PDF.js
 */
export async function extractTextWithPositions(
  file: File
): Promise<PageTextData[]> {
  const pdfjsLib = await getPdfJs();
  if (!pdfjsLib) throw new Error("PDF.js not available");

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  const pagesData: PageTextData[] = [];

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    const items: TextItem[] = [];
    let fullText = "";

    for (const item of textContent.items as any[]) {
      if (item.str) {
        // Get transform matrix to calculate position
        const transform = item.transform || [1, 0, 0, 1, 0, 0];
        const x = transform[4];
        const y = viewport.height - transform[5]; // Flip Y coordinate
        
        // Estimate width and height from font size
        const fontSize = item.height || (transform[0] || 12);
        const width = item.width || (item.str.length * fontSize * 0.6);
        const height = fontSize;

        items.push({
          text: item.str,
          x,
          y,
          width,
          height,
          fontSize,
        });

        fullText += item.str + " ";
      }
    }

    pagesData.push({
      pageNumber: i,
      items,
      fullText: fullText.trim(),
    });
  }

  return pagesData;
}

