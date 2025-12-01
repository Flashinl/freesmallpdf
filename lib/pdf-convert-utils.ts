import { getPdfJs } from "./ocr-utils";

/**
 * Convert PDF pages to images (PNG or JPG)
 */
export async function pdfToImages(
  file: File,
  format: "png" | "jpg" = "png",
  scale: number = 2.0,
  onProgress?: (progress: number, status: string) => void
): Promise<File[]> {
  const pdfjsLib = await getPdfJs();
  if (!pdfjsLib) throw new Error("PDF.js not available");

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  const imageFiles: File[] = [];

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.(
      Math.round((i / totalPages) * 100),
      `Converting page ${i} of ${totalPages}...`
    );

    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) continue;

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

    // Convert canvas to image
    const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
    const quality = format === "jpg" ? 0.95 : undefined;

    // Convert canvas to blob synchronously
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, mimeType, quality);
    });

    if (blob) {
      const imageFile = new File(
        [blob],
        `${file.name.replace(/\.pdf$/i, "")}_page_${i}.${format}`,
        { type: mimeType }
      );
      imageFiles.push(imageFile);
    }
  }

  onProgress?.(100, "Conversion complete!");
  return imageFiles;
}

/**
 * Extract text from PDF and convert to Excel format
 * This is a simplified version that extracts text in a table-like structure
 */
export async function pdfToExcel(
  file: File,
  onProgress?: (progress: number, status: string) => void
): Promise<File> {
  const XLSX = await import("xlsx");
  const pdfjsLib = await getPdfJs();
  if (!pdfjsLib) throw new Error("PDF.js not available");

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  // Extract text from all pages
  const allData: any[][] = [];

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.(
      Math.round((i / totalPages) * 100),
      `Extracting text from page ${i} of ${totalPages}...`
    );

    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();

    // Group text items by lines (similar Y coordinates)
    const lines: Map<number, string[]> = new Map();

    for (const item of textContent.items as any[]) {
      if (!item.str || !item.transform) continue;

      const transform = item.transform;
      const y = Math.round(transform[5] / 10) * 10; // Round to group by line

      if (!lines.has(y)) {
        lines.set(y, []);
      }
      lines.get(y)!.push(item.str);
    }

    // Convert lines to rows
    const sortedLines = Array.from(lines.entries()).sort((a, b) => b[0] - a[0]); // Sort by Y (top to bottom)

    // Add page header
    allData.push([`Page ${i}`]);
    allData.push([]);

    for (const [_, words] of sortedLines) {
      allData.push(words);
    }

    // Add separator between pages
    if (i < totalPages) {
      allData.push([]);
    }
  }

  // Create workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(allData);

  // Set column widths
  const maxCols = Math.max(...allData.map((row) => row.length));
  const colWidths = Array(maxCols).fill({ wch: 20 });
  ws["!cols"] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, "Extracted Text");

  // Generate Excel file
  const excelBuffer = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  const excelFile = new File(
    [excelBuffer],
    file.name.replace(/\.pdf$/i, ".xlsx"),
    { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }
  );

  onProgress?.(100, "Excel file created!");
  return excelFile;
}

