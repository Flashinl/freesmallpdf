export interface Tool {
  id: string;
  name: string;
  description: string;
  icon: string;
  href: string;
  category: "popular" | "convert" | "organize" | "edit" | "security";
  popular?: boolean;
}

export const tools: Tool[] = [
  // Popular Tools
  {
    id: "compress",
    name: "Compress PDF",
    description: "Reduce file size without losing quality",
    icon: "📦",
    href: "/compress",
    category: "popular",
    popular: true,
  },
  {
    id: "merge",
    name: "Merge PDF",
    description: "Combine multiple PDFs into one",
    icon: "📄📄",
    href: "/merge",
    category: "popular",
    popular: true,
  },
  {
    id: "split",
    name: "Split PDF",
    description: "Divide PDF into multiple files",
    icon: "✂️",
    href: "/split",
    category: "popular",
    popular: true,
  },
  {
    id: "pdf-to-word",
    name: "PDF to Word",
    description: "Convert PDF to editable .docx",
    icon: "📄→📝",
    href: "/convert/pdf-to-word",
    category: "convert",
    popular: true,
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    description: "Convert JPG, PNG to PDF",
    icon: "🖼️→📄",
    href: "/convert/image-to-pdf",
    category: "convert",
    popular: true,
  },
  {
    id: "sign",
    name: "Sign PDF",
    description: "Add electronic signature",
    icon: "✍️",
    href: "/sign",
    category: "edit",
    popular: true,
  },
  // Convert Tools
  {
    id: "word-to-pdf",
    name: "Word to PDF",
    description: "Convert .doc/.docx to PDF",
    icon: "📝→📄",
    href: "/convert/word-to-pdf",
    category: "convert",
  },
  {
    id: "pdf-to-excel",
    name: "PDF to Excel",
    description: "Extract tables to .xlsx",
    icon: "📄→📊",
    href: "/convert/pdf-to-excel",
    category: "convert",
  },
  {
    id: "excel-to-pdf",
    name: "Excel to PDF",
    description: "Convert .xls/.xlsx to PDF",
    icon: "📊→📄",
    href: "/convert/excel-to-pdf",
    category: "convert",
  },
  {
    id: "pdf-to-ppt",
    name: "PDF to PowerPoint",
    description: "Convert PDF to .pptx",
    icon: "📄→📽️",
    href: "/convert/pdf-to-ppt",
    category: "convert",
  },
  {
    id: "ppt-to-pdf",
    name: "PowerPoint to PDF",
    description: "Convert .ppt/.pptx to PDF",
    icon: "📽️→📄",
    href: "/convert/ppt-to-pdf",
    category: "convert",
  },
  {
    id: "pdf-to-jpg",
    name: "PDF to JPG",
    description: "Export pages as images",
    icon: "📄→🖼️",
    href: "/convert/pdf-to-jpg",
    category: "convert",
  },
  {
    id: "jpg-to-pdf",
    name: "JPG to PDF",
    description: "Convert images to PDF",
    icon: "🖼️→📄",
    href: "/convert/jpg-to-pdf",
    category: "convert",
  },
  {
    id: "pdf-to-png",
    name: "PDF to PNG",
    description: "Export as PNG images",
    icon: "📄→🖼️",
    href: "/convert/pdf-to-png",
    category: "convert",
  },
  // Organize Tools
  {
    id: "rotate",
    name: "Rotate PDF",
    description: "Rotate pages 90°, 180°, 270°",
    icon: "🔄",
    href: "/rotate",
    category: "organize",
  },
  {
    id: "delete-pages",
    name: "Delete Pages",
    description: "Remove unwanted pages",
    icon: "🗑️",
    href: "/delete-pages",
    category: "organize",
  },
  {
    id: "extract-pages",
    name: "Extract Pages",
    description: "Pick specific pages",
    icon: "📑",
    href: "/extract-pages",
    category: "organize",
  },
  {
    id: "reorder",
    name: "Reorder Pages",
    description: "Drag-and-drop reorganization",
    icon: "📋",
    href: "/reorder",
    category: "organize",
  },
  {
    id: "crop",
    name: "Crop PDF",
    description: "Trim margins and resize",
    icon: "✂️",
    href: "/crop",
    category: "organize",
  },
  // Edit Tools
  {
    id: "edit",
    name: "Edit PDF",
    description: "Add text, images, shapes",
    icon: "✏️",
    href: "/edit",
    category: "edit",
  },
  {
    id: "watermark",
    name: "Add Watermark",
    description: "Text or image watermark",
    icon: "💧",
    href: "/watermark",
    category: "edit",
  },
  {
    id: "page-numbers",
    name: "Add Page Numbers",
    description: "Insert page numbers",
    icon: "🔢",
    href: "/page-numbers",
    category: "edit",
  },
  {
    id: "redact",
    name: "Redact PDF",
    description: "Permanently remove content",
    icon: "🖍️",
    href: "/redact",
    category: "edit",
  },
  // Security Tools
  {
    id: "protect",
    name: "Protect PDF",
    description: "Add password protection",
    icon: "🔒",
    href: "/protect",
    category: "security",
  },
  {
    id: "unlock",
    name: "Unlock PDF",
    description: "Remove password",
    icon: "🔓",
    href: "/unlock",
    category: "security",
  },
  {
    id: "flatten",
    name: "Flatten PDF",
    description: "Make uneditable, merge layers",
    icon: "📌",
    href: "/flatten",
    category: "security",
  },
  {
    id: "ocr",
    name: "OCR PDF",
    description: "Make scanned docs searchable",
    icon: "👁️",
    href: "/ocr",
    category: "security",
  },
];

export function getPopularTools(): Tool[] {
  return tools.filter((tool) => tool.popular);
}

export function getToolsByCategory(category: Tool["category"]): Tool[] {
  return tools.filter((tool) => tool.category === category);
}

export function searchTools(query: string): Tool[] {
  const lowerQuery = query.toLowerCase();
  return tools.filter(
    (tool) =>
      tool.name.toLowerCase().includes(lowerQuery) ||
      tool.description.toLowerCase().includes(lowerQuery)
  );
}

export function getConversionTools(): Tool[] {
  return tools.filter((tool) => tool.category === "convert");
}
