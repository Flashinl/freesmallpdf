"use client";

import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import Link from "next/link";
import { Search, ChevronDown } from "lucide-react";
import { tools, getPopularTools, searchTools, getConversionTools } from "@/lib/tools";

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | "popular" | "convert" | "organize" | "edit" | "security"
  >("all");
  const [showConverterDropdown, setShowConverterDropdown] = useState(false);
  const [selectedConverter, setSelectedConverter] = useState<string | null>(null);

  const conversionTools = getConversionTools();

  const filteredTools = useMemo(() => {
    let filtered = tools;

    if (selectedCategory === "popular") {
      filtered = getPopularTools();
    } else if (selectedCategory !== "all") {
      // Filter out conversion tools when showing convert category - they'll be in the consolidated box
      if (selectedCategory === "convert") {
        filtered = filtered.filter((tool) => tool.category !== "convert");
      } else {
        filtered = filtered.filter((tool) => tool.category === selectedCategory);
      }
    } else {
      // In "all" view, filter out conversion tools - they'll be in the consolidated box
      filtered = filtered.filter((tool) => tool.category !== "convert");
    }

    if (searchQuery) {
      const searchResults = searchTools(searchQuery);
      // Filter out conversion tools from search results
      filtered = searchResults.filter((tool) => tool.category !== "convert");
    }

    return filtered;
  }, [searchQuery, selectedCategory]);

  const handleConverterSelect = (toolId: string, href: string) => {
    setSelectedConverter(toolId);
    setShowConverterDropdown(false);
    window.location.href = href;
  };

  const categories = [
    { id: "all", name: "All Tools" },
    { id: "popular", name: "Most Popular" },
    { id: "convert", name: "Convert" },
    { id: "organize", name: "Organize" },
    { id: "edit", name: "Edit" },
    { id: "security", name: "Security" },
  ];

  return (
    <Layout>
      {/* Hero Section */}
      <div className="text-center py-16 sm:py-20 lg:py-24">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-800 mb-6 leading-tight">
          We make PDF easy.
        </h1>
        <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto mb-12">
          All the tools you need to work with PDFs in one place. Free, fast, and secure.
        </p>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 text-base border-2 border-gray-200 rounded-xl bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id as any)}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                ${
                  selectedCategory === category.id
                    ? "bg-primary text-white shadow-md"
                    : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                }
              `}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Tools Grid */}
      {(filteredTools.length > 0 || selectedCategory === "all" || selectedCategory === "convert") ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 mb-16">
          {/* PDF Converter - Consolidated Box */}
          {(selectedCategory === "all" || selectedCategory === "convert") && (
            <div className="group tool-card bg-white rounded-2xl p-6 border border-gray-200 shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col relative">
              <div className="flex items-start gap-4 mb-3">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-lighter flex items-center justify-center text-2xl group-hover:bg-primary-light transition-colors">
                  🔄
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-800 mb-1 group-hover:text-primary transition-colors">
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
                      <span className="text-sm text-gray-700">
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
                        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                          {conversionTools.map((tool) => (
                            <button
                              key={tool.id}
                              onClick={() => handleConverterSelect(tool.id, tool.href)}
                              className="w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-lg">{tool.icon}</span>
                                <div>
                                  <div className="text-sm font-medium text-gray-800">{tool.name}</div>
                                  <div className="text-xs text-gray-500">{tool.description}</div>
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
          )}

          {/* Other Tools */}
          {filteredTools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.href}
              className="group tool-card bg-white rounded-2xl p-6 border border-gray-200 shadow-card hover:shadow-card-hover hover:-translate-y-2 transition-all duration-300 cursor-pointer flex flex-col"
            >
              <div className="flex items-start gap-4 mb-3">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-lighter flex items-center justify-center text-2xl group-hover:bg-primary-light transition-colors">
                  {tool.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-800 mb-1 group-hover:text-primary transition-colors">
                    {tool.name}
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {tool.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-lg text-gray-600">
            No tools found. Try a different search.
          </p>
        </div>
      )}
    </Layout>
  );
}
