import { PDFDocument, degrees } from "pdf-lib";

export async function compressPDF(
  file: File,
  level: "light" | "balanced" | "maximum"
): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);

  // For now, we'll use pdf-lib's basic compression
  // In production, you'd want to use more advanced compression
  const pdfBytes = await pdfDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  return new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
}

export async function mergePDFs(files: File[]): Promise<Blob> {
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(arrayBuffer);
    const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => mergedPdf.addPage(page));
  }

  const pdfBytes = await mergedPdf.save();
  return new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
}

export async function splitPDF(
  file: File,
  ranges: Array<{ start: number; end: number }>
): Promise<Blob[]> {
  const arrayBuffer = await file.arrayBuffer();
  const sourcePdf = await PDFDocument.load(arrayBuffer);
  const results: Blob[] = [];

  for (const range of ranges) {
    const newPdf = await PDFDocument.create();
    const pages = await newPdf.copyPages(
      sourcePdf,
      Array.from({ length: range.end - range.start + 1 }, (_, i) => range.start + i)
    );
    pages.forEach((page) => newPdf.addPage(page));

    const pdfBytes = await newPdf.save();
    results.push(new Blob([pdfBytes as BlobPart], { type: "application/pdf" }));
  }

  return results;
}

export async function rotatePDF(
  file: File,
  pageIndices: number[],
  angle: 90 | 180 | 270
): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  const pages = pdfDoc.getPages();

  // If pageIndices is empty, rotate all pages
  const indicesToRotate =
    pageIndices.length === 0
      ? Array.from({ length: pages.length }, (_, i) => i)
      : pageIndices;

  indicesToRotate.forEach((index) => {
    if (pages[index]) {
      // pdf-lib setRotation requires a Rotation object
      pages[index].setRotation(degrees(angle));
    }
  });

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
}

export async function deletePages(
  file: File,
  pageIndicesToDelete: number[]
): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  const totalPages = pdfDoc.getPageCount();

  const pagesToKeep = Array.from({ length: totalPages }, (_, i) => i).filter(
    (index) => !pageIndicesToDelete.includes(index)
  );

  const newPdf = await PDFDocument.create();
  const copiedPages = await newPdf.copyPages(pdfDoc, pagesToKeep);
  copiedPages.forEach((page) => newPdf.addPage(page));

  const pdfBytes = await newPdf.save();
  return new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
}

export async function extractPages(
  file: File,
  pageIndices: number[]
): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  const sourcePdf = await PDFDocument.load(arrayBuffer);
  const newPdf = await PDFDocument.create();

  const copiedPages = await newPdf.copyPages(sourcePdf, pageIndices);
  copiedPages.forEach((page) => newPdf.addPage(page));

  const pdfBytes = await newPdf.save();
  return new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
}

