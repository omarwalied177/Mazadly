import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { HeroSection } from "./HeroSection";
import { SearchFilter } from "./SearchFilter";
import { AuctionGrid } from "../../auctions/components/AuctionGrid";
import { RequestFeed } from "../../requests/components/RequestFeed";
import { TrustBanner } from "./TrustBanner";
import { DashboardSnippet } from "./DashboardSnippet";
import { defaultMarketplaceFilters, type MarketplaceFilters } from "../lib/marketplaceFilters";

export function LandingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<MarketplaceFilters>(defaultMarketplaceFilters);

  const handleFiltersChange = (updates: Partial<MarketplaceFilters>) => {
    setFilters((current) => ({ ...current, ...updates }));
  };

  const handleSearch = () => {
    const sectionId = filters.view === "products" ? "auctions" : "requests";
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  useEffect(() => {
    const sectionId = location.hash.replace("#", "");
    if (!sectionId) return;

    // If the target section belongs to a conditionally-rendered view, switch to it first
    if (sectionId === "auctions") {
      setFilters((f) => ({ ...f, view: "products" }));
    } else if (sectionId === "requests") {
      setFilters((f) => ({ ...f, view: "requests" }));
    }

    // Use setTimeout so the DOM has time to render the newly-shown section
    const timer = setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => clearTimeout(timer);
  }, [location]);

  const showProducts = filters.view === "products";
  const showRequests = filters.view === "requests";

  return (
    <>
      <HeroSection />
      <SearchFilter
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onSearch={handleSearch}
      />
      {showProducts && (
        <AuctionGrid
          category={filters.category}
          query={filters.query}
          onViewAll={() => {
            handleFiltersChange({ view: "products" });
            document.getElementById("auctions")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      )}
      {showRequests && (
        <RequestFeed
          category={filters.category}
          query={filters.query}
          onViewAll={() => navigate("/requests")}
        />
      )}
      <TrustBanner />
      <DashboardSnippet />
    </>
  );
}
