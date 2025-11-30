import { create } from "zustand";

interface ThemeStore {
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;
}

// Simple theme store without persist for now
// Can add persist later if needed
export const useThemeStore = create<ThemeStore>((set) => ({
  theme: typeof window !== "undefined" 
    ? (localStorage.getItem("theme") as "light" | "dark" | "system") || "system"
    : "system",
  setTheme: (theme) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("theme", theme);
    }
    set({ theme });
  },
}));

interface FileStore {
  currentFile: File | null;
  setCurrentFile: (file: File | null) => void;
  files: File[];
  addFile: (file: File) => void;
  removeFile: (index: number) => void;
  clearFiles: () => void;
}

export const useFileStore = create<FileStore>((set) => ({
  currentFile: null,
  setCurrentFile: (file) => set({ currentFile: file }),
  files: [],
  addFile: (file) => set((state) => ({ files: [...state.files, file] })),
  removeFile: (index) =>
    set((state) => ({
      files: state.files.filter((_, i) => i !== index),
    })),
  clearFiles: () => set({ files: [], currentFile: null }),
}));

