"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/lib/store";

export function ThemeToggle() {
  const { theme, setTheme } = useThemeStore();

  const toggleTheme = () => {
    // Simple toggle between light and dark
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
  };

  const getIcon = () => {
    // Check actual applied theme (accounting for system preference)
    const root = typeof window !== "undefined" ? window.document.documentElement : null;
    const isDark = root?.classList.contains("dark");
    
    return isDark ? (
      <Sun className="h-5 w-5" />
    ) : (
      <Moon className="h-5 w-5" />
    );
  };

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300"
      aria-label="Toggle theme"
    >
      {getIcon()}
    </button>
  );
}
