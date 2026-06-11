import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { MarketplaceFilters } from "../lib/marketplaceFilters";

const categories = [
  { label: "All Categories", icon: "🏷️" },
  { label: "Electronics", icon: "💻" },
  { label: "Fashion", icon: "👗" },
  { label: "Collectibles", icon: "🏺" },
  { label: "Vehicles", icon: "🚗" },
  { label: "Art", icon: "🎨" },
  { label: "Sports", icon: "⚽" },
  { label: "Jewelry", icon: "💎" },
];

interface SearchFilterProps {
  filters: MarketplaceFilters;
  onFiltersChange: (updates: Partial<MarketplaceFilters>) => void;
  onSearch: () => void;
}

export function SearchFilter({ filters, onFiltersChange, onSearch }: SearchFilterProps) {
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const { view: activeToggle, category: activeCategory, query: searchValue } = filters;

  return (
    <section id="marketplace" className="py-6 sticky top-16 z-40 border-b scroll-mt-16" style={{ backgroundColor: "#ffffff", borderColor: "#E5E7EB" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Toggle + Search Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-5">
          {/* Toggle Pill */}
          <div className="flex rounded-xl p-1 shrink-0" style={{ backgroundColor: "#F1F5F9" }}>
            {[
              { key: "products" as const, label: "Products for Sale" },
              { key: "requests" as const, label: "Active Requests" },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => onFiltersChange({ view: item.key })}
                className="px-5 py-2 rounded-lg text-sm transition-all"
                style={{
                  backgroundColor: activeToggle === item.key ? "#0B192C" : "transparent",
                  color: activeToggle === item.key ? "#ffffff" : "#8896AB",
                  fontWeight: activeToggle === item.key ? 600 : 400,
                }}
              >
                {item.label}
                {item.key === "requests" && (
                  <span className="ml-2 px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: "rgba(245,158,11,0.2)", color: "#F59E0B" }}>
                    New
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border" style={{ borderColor: "#E5E7EB", backgroundColor: "#F9FAFB" }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: "#8896AB" }} />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onFiltersChange({ query: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSearch();
              }}
              placeholder={activeToggle === "products" ? "Search products, brands, models..." : "Search open requests..."}
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: "#0B192C" }}
            />
            <button
              type="button"
              onClick={() => setShowExtraFilters((open) => !open)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors hover:bg-gray-100 cursor-pointer"
              style={{
                borderColor: showExtraFilters ? "#0B192C" : "#D1D5DB",
                color: showExtraFilters ? "#0B192C" : "#374151",
                backgroundColor: showExtraFilters ? "#F1F5F9" : "transparent",
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>

          {/* Search CTA */}
          <button
            type="button"
            onClick={onSearch}
            className="px-6 py-3 rounded-xl text-sm text-white transition-all hover:opacity-90 shrink-0 cursor-pointer"
            style={{ backgroundColor: "#0B192C", fontWeight: 600 }}
          >
            Search
          </button>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat.label}
              onClick={() => onFiltersChange({ category: cat.label })}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all shrink-0"
              style={{
                backgroundColor: activeCategory === cat.label ? "#0B192C" : "#F1F5F9",
                color: activeCategory === cat.label ? "#ffffff" : "#374151",
                fontWeight: activeCategory === cat.label ? 600 : 400,
              }}
            >
              <span>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {showExtraFilters && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: "#E5E7EB", backgroundColor: "#F9FAFB" }}>
            <span className="text-xs" style={{ color: "#8896AB", fontWeight: 600 }}>
              Active filters
            </span>
            <span className="text-xs px-3 py-1.5 rounded-full" style={{ backgroundColor: "#EEF2FF", color: "#4338CA", fontWeight: 600 }}>
              {activeCategory}
            </span>
            {searchValue.trim() && (
              <span className="text-xs px-3 py-1.5 rounded-full" style={{ backgroundColor: "#EEF2FF", color: "#4338CA", fontWeight: 600 }}>
                "{searchValue.trim()}"
              </span>
            )}
            <button
              type="button"
              onClick={() => onFiltersChange({ category: "All Categories", query: "" })}
              className="ml-auto text-xs cursor-pointer bg-transparent border-0"
              style={{ color: "#3B82F6", fontWeight: 600 }}
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
