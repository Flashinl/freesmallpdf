"use client";

import { cn } from "@/lib/utils";

interface ProgressIndicatorProps {
  progress: number;
  status: string;
  className?: string;
}

export function ProgressIndicator({
  progress,
  status,
  className,
}: ProgressIndicatorProps) {
  return (
    <div className={cn("w-full max-w-4xl mx-auto", className)}>
      <div className="p-8 bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-lg font-semibold text-gray-800">
            {status}
          </span>
          <span className="text-lg font-semibold text-primary">
            {Math.round(progress)}%
          </span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
          <div
            className="bg-primary h-3 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
