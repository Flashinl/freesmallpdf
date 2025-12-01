import { create } from "zustand";

interface ThemeStore {
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;
  initialized: boolean;
  initializeTheme: () => void;
}

// Initialize with "light" to avoid hydration mismatch
// Theme will be loaded from localStorage in useEffect
export const useThemeStore = create<ThemeStore>((set) => ({
  theme: "light",
  initialized: false,
  initializeTheme: () => {
    if (typeof window !== "undefined" && !useThemeStore.getState().initialized) {
      const stored = localStorage.getItem("theme") as "light" | "dark" | "system" | null;
      if (stored) {
        set({ theme: stored, initialized: true });
      } else {
        set({ theme: "light", initialized: true });
      }
    }
  },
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

