"use client";

import { useState } from "react";
import { Layout } from "@/components/Layout";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { tools, getConversionTools } from "@/lib/tools";

export default function HomePage() {
  const [showConverterDropdown, setShowConverterDropdown] = useState(false);
  const [selectedConverter, setSelectedConverter] = useState<string | null>(null);

  const conversionTools = getConversionTools();

  // Filter out conversion tools - they'll be in the consolidated box
  const filteredTools = tools.filter((tool) => tool.category !== "convert");

  const handleConverterSelect = (toolId: string, href: string) => {
    setSelectedConverter(toolId);
    setShowConverterDropdown(false);
    window.location.href = href;
  };


  return (
    <Layout>
      {/* Hero Section */}
      <div className="text-center py-16 sm:py-20 lg:py-24">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-800 dark:text-slate-100 mb-6 leading-tight">
          We make PDFs easy.
        </h1>
        <p className="text-lg sm:text-xl text-gray-600 dark:text-slate-300 max-w-2xl mx-auto mb-12">
          All the tools you need to work with PDFs in one place. Free, fast, and secure.
        </p>
      </div>

      {/* Tools Grid */}
      {filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 mb-16">
          {/* PDF Converter - Consolidated Box */}
          <div className="group tool-card bg-surface-light dark:bg-slate-800 rounded-2xl p-6 border border-primary/10 dark:border-slate-700 shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col relative">
              <div className="flex items-start gap-4 mb-3">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-lighter dark:bg-primary/20 flex items-center justify-center text-2xl group-hover:bg-primary-light dark:group-hover:bg-primary/30 transition-colors">
                  🔄
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100 mb-1 group-hover:text-primary dark:group-hover:text-slate-300 transition-colors">
                    PDF Converter
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                    Convert PDF to other formats and vice versa
                  </p>
                  
                  {/* Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setShowConverterDropdown(!showConverterDropdown)}
                      className="w-full px-4 py-2 text-left bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg flex items-center justify-between transition-colors"
                    >
                      <span className="text-sm text-gray-700 dark:text-slate-300">
                        {selectedConverter 
                          ? conversionTools.find(t => t.id === selectedConverter)?.name || "Select conversion..."
                          : "Select conversion..."}
                      </span>
                      <ChevronDown 
                        className={`h-4 w-4 text-gray-500 transition-transform ${showConverterDropdown ? 'rotate-180' : ''}`} 
                      />
                    </button>
                    
                    {showConverterDropdown && (
                      <>
                        <div 
                          className="fixed inset-0 z-10" 
                          onClick={() => setShowConverterDropdown(false)}
                        />
                        <div className="absolute z-20 w-full mt-1 bg-surface-light dark:bg-slate-800 border border-primary/20 dark:border-slate-700 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                          {conversionTools.map((tool) => (
                            <button
                              key={tool.id}
                              onClick={() => handleConverterSelect(tool.id, tool.href)}
                              className="w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-lg">{tool.icon}</span>
                                <div>
                                  <div className="text-sm font-medium text-gray-800 dark:text-slate-100">{tool.name}</div>
                                  <div className="text-xs text-gray-500 dark:text-slate-300">{tool.description}</div>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

          {/* Other Tools */}
          {filteredTools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.href}
              className="group tool-card bg-surface-light dark:bg-slate-800 rounded-2xl p-6 border border-primary/10 dark:border-slate-700 shadow-card hover:shadow-card-hover hover:-translate-y-2 transition-all duration-300 cursor-pointer flex flex-col"
            >
              <div className="flex items-start gap-4 mb-3">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-lighter dark:bg-primary/20 flex items-center justify-center text-2xl group-hover:bg-primary-light dark:group-hover:bg-primary/30 transition-colors">
                  {tool.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-100 mb-1 group-hover:text-primary dark:group-hover:text-slate-300 transition-colors">
                    {tool.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-slate-300 line-clamp-2">
                    {tool.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-lg text-gray-600 dark:text-slate-300">
            No tools found. Try a different search.
          </p>
        </div>
      )}
    </Layout>
  );
}
