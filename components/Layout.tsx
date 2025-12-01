"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, ArrowLeft } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  showBack?: boolean;
}

export function Layout({
  children,
  title,
  description,
  showBack = false,
}: LayoutProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div className="min-h-screen bg-background-tint dark:bg-slate-900">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-50 bg-surface dark:bg-gray-900 border-b border-primary/20 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              {showBack && !isHome && (
                <Link
                  href="/"
                  className="p-2 hover:bg-primary/10 dark:hover:bg-gray-800 rounded-lg transition-colors"
                  aria-label="Go back"
                >
                  <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                </Link>
              )}
              <Link href="/" className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-primary">
                  <FileText className="h-6 w-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-primary dark:text-primary-light">
                  PDFTools
                </span>
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className={cn(
        "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
        !isHome && "py-12"
      )}>
        {(title || description) && (
          <div className="text-center mb-12">
            {title && (
              <h1 className="text-4xl sm:text-5xl font-bold text-gray-800 dark:text-slate-100 mb-4">
                {title}
              </h1>
            )}
            {description && (
              <p className="text-lg text-gray-600 dark:text-slate-300 max-w-2xl mx-auto">
                {description}
              </p>
            )}
          </div>
        )}
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-primary/20 dark:border-gray-800 mt-20 py-12 bg-surface dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 text-sm text-gray-600 dark:text-gray-300">
            <span className="px-4 py-2 rounded-full bg-primary-lighter text-primary font-medium">
              ✓ 100% Free
            </span>
            <span className="px-4 py-2 rounded-full bg-primary-lighter text-primary font-medium">
              ✓ No Limits
            </span>
            <span className="px-4 py-2 rounded-full bg-primary-lighter text-primary font-medium">
              ✓ Secure
            </span>
            <span className="px-4 py-2 rounded-full bg-primary-lighter text-primary font-medium">
              ✓ No Sign-up
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
