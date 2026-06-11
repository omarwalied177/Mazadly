import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { ChevronRight, Eye, Flame, Gavel, Heart, TrendingUp } from "lucide-react";
import { matchesCategory, matchesQuery } from "../../common/lib/marketplaceFilters";
import {
  fetchAuctionAds,
  getAdImage,
  getTimeLeft,
  type ApiAd,
} from "../../../shared/api/ads";

function CountdownTimer({ initial }: { initial: { h: number; m: number; s: number } }) {
  const [time, setTime] = useState(initial);

  useEffect(() => {
    const interval = setInterval(() => {
      setTime((prev) => {
        let { h, m, s } = prev;
        if (s > 0) { s--; }
        else if (m > 0) { m--; s = 59; }
        else if (h > 0) { h--; m = 59; s = 59; }
        return { h, m, s };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const isUrgent = time.h === 0 && time.m < 60;

  return (
    <div className="flex items-center gap-1">
      {[
        { val: time.h, label: "h" },
        { val: time.m, label: "m" },
        { val: time.s, label: "s" },
      ].map(({ val, label }, i) => (
        <span key={label}>
          <span
            className="inline-flex items-center justify-center w-9 h-8 rounded-md text-xs"
            style={{
              backgroundColor: isUrgent ? "rgba(239,68,68,0.1)" : "rgba(11,25,44,0.06)",
              color: isUrgent ? "#EF4444" : "#0B192C",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {String(val).padStart(2, "0")}{label}
          </span>
          {i < 2 && <span className="text-xs" style={{ color: "#8896AB" }}>:</span>}
        </span>
      ))}
    </div>
  );
}

export function AuctionGrid({ category, query, onViewAll }: { category: string; query: string; onViewAll?: () => void }) {
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [auctions, setAuctions] = useState<ApiAd[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const loadAuctions = async () => {
      try {
        setLoadError("");
        const data = await fetchAuctionAds();
        setAuctions(data);
      } catch (error) {
        console.error("Failed to fetch auctions:", error);
        setLoadError("Could not load auctions from the server.");
      } finally {
        setIsLoading(false);
      }
    };

    loadAuctions();

    // Silently refresh auction data every 15 seconds so current bids stay up to date
    const interval = setInterval(async () => {
      try {
        const data = await fetchAuctionAds();
        setAuctions(data);
      } catch {
        // Ignore background refresh errors silently
      }
    }, 15_000);

    return () => clearInterval(interval);
  }, []);

  const filteredAuctions = useMemo(
    () =>
      auctions.filter((auction) => {
        const searchableText = [
          auction.title,
          auction.category,
          auction.sellerName || "",
        ].join(" ");
        return matchesCategory(auction.category, category) && matchesQuery(searchableText, query);
      }),
    [auctions, category, query],
  );

  const toggleLike = (id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <section id="auctions" className="py-16 bg-white scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Gavel className="w-5 h-5" style={{ color: "#F59E0B" }} />
              <span className="text-sm" style={{ color: "#F59E0B", fontWeight: 600 }}>Live Bidding</span>
            </div>
            <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
              Active Auctions
            </h2>
            <p className="mt-2" style={{ color: "#8896AB" }}>
              Real-time bidding with escrow-secured payments.
            </p>
          </div>
          <button onClick={onViewAll} className="hidden sm:flex items-center gap-1.5 text-sm cursor-pointer hover:opacity-70 transition-opacity" style={{ color: "#0B192C", fontWeight: 600 }}>
            All Auctions <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Auction Grid */}
        {isLoading ? (
          <div className="rounded-2xl border px-6 py-12 text-center" style={{ borderColor: "#E5E7EB", backgroundColor: "#F8FAFC" }}>
            <p style={{ color: "#8896AB" }}>Loading auctions...</p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border px-6 py-12 text-center" style={{ borderColor: "#E5E7EB", backgroundColor: "#F8FAFC" }}>
            <p style={{ color: "#0B192C", fontWeight: 700 }}>{loadError}</p>
            <p className="mt-2 text-sm" style={{ color: "#8896AB" }}>
              Make sure the backend server is running on port 5000.
            </p>
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="rounded-2xl border px-6 py-12 text-center" style={{ borderColor: "#E5E7EB", backgroundColor: "#F8FAFC" }}>
            <p style={{ color: "#0B192C", fontWeight: 700 }}>No auctions match your search</p>
            <p className="mt-2 text-sm" style={{ color: "#8896AB" }}>
              Try another category or search term.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAuctions.map((auction) => {
            const timeLeft = getTimeLeft(auction.auctionEndDate);
            const isHot = (auction.bidsCount || 0) >= 10 || timeLeft.h === 0;

            return (
            <div
              key={auction._id}
              className="rounded-2xl overflow-hidden border transition-all hover:shadow-xl hover:-translate-y-1 group"
              style={{ borderColor: "#E5E7EB" }}
            >
              {/* Image */}
              <div className="relative overflow-hidden" style={{ height: "210px" }}>
                <img
                  src={getAdImage(auction)}
                  alt={auction.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {/* Overlay Badges */}
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs text-white" style={{ backgroundColor: "rgba(11,25,44,0.75)", backdropFilter: "blur(4px)", fontWeight: 600 }}>
                    {auction.category}
                  </span>
                  {isHot && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs" style={{ backgroundColor: "rgba(239,68,68,0.85)", color: "#fff", fontWeight: 600 }}>
                      <Flame className="w-3 h-3" /> Hot
                    </span>
                  )}
                </div>

                {/* Like Button */}
                <button
                  onClick={() => toggleLike(auction._id)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all"
                  style={{ backgroundColor: "rgba(255,255,255,0.9)", backdropFilter: "blur(4px)" }}
                >
                  <Heart
                    className="w-4 h-4 transition-colors"
                    style={{ color: likedIds.includes(auction._id) ? "#EF4444" : "#9CA3AF", fill: likedIds.includes(auction._id) ? "#EF4444" : "transparent" }}
                  />
                </button>

                {/* Watchers */}
                <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-white" style={{ backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}>
                  <Eye className="w-3 h-3" />
                  {auction.watchers || 0}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5">
                <div className="mb-1 text-xs" style={{ color: "#8896AB" }}>
                  by <span style={{ color: "#3B82F6", fontWeight: 600 }}>{auction.sellerName || "Mazadly Seller"}</span>
                  {" · "}⭐ {auction.sellerRating || 4.8}
                </div>
                <h3 className="mb-4" style={{ color: "#0B192C", fontWeight: 700, fontSize: "1rem", lineHeight: 1.4 }}>
                  {auction.title}
                </h3>

                {/* Timer */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs mb-1.5" style={{ color: "#8896AB" }}>Ends in</div>
                    <CountdownTimer initial={timeLeft} />
                  </div>
                  <div className="text-right">
                    <div className="text-xs" style={{ color: "#8896AB" }}>{auction.bidsCount || 0} bids</div>
                    <div className="flex items-center gap-1 mt-1">
                      <TrendingUp className="w-3.5 h-3.5" style={{ color: "#10B981" }} />
                      <span className="text-xs" style={{ color: "#10B981", fontWeight: 600 }}>Active</span>
                    </div>
                  </div>
                </div>

                {/* Bid info */}
                <div className="flex items-end justify-between py-3 px-4 rounded-xl mb-4" style={{ backgroundColor: "#F8FAFC" }}>
                  <div>
                    <div className="text-xs mb-0.5" style={{ color: "#8896AB" }}>Current Bid</div>
                    <div style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.4rem" }}>
                      ${(auction.currentBid ?? auction.startingBid ?? 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs" style={{ color: "#8896AB" }}>Started at</div>
                    <div className="text-sm" style={{ color: "#8896AB", fontWeight: 600 }}>${(auction.startingBid || 0).toLocaleString()}</div>
                  </div>
                </div>

                {/* CTA */}
                <button
                  type="button"
                  onClick={() => navigate(`/place-bid/${auction._id}`)}
                  className="w-full py-3 rounded-xl text-sm transition-all hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer border-0"
                  style={{ backgroundColor: "#0B192C", color: "#ffffff", fontWeight: 700 }}
                >
                  <Gavel className="w-4 h-4" />
                  Place Bid
                </button>
              </div>
            </div>
          )})}
        </div>
        )}
      </div>
    </section>
  );
}
