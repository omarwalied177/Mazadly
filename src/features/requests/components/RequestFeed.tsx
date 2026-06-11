import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, ChevronRight, Clock, Tag, TrendingUp } from "lucide-react";
import { matchesCategory, matchesQuery } from "../../common/lib/marketplaceFilters";
import {
  fetchRequests,
  mapRequestToCard,
  type RequestCard,
} from "../../../shared/api/requests";

export function RequestFeed({ category, query, onViewAll }: { category: string; query: string; onViewAll?: () => void }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedRequests, setFeedRequests] = useState<RequestCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  const filteredRequests = useMemo(
    () =>
      feedRequests.filter((request) => {
        const searchableText = [
          request.item,
          request.description,
          request.category,
          request.user,
          ...request.tags,
        ].join(" ");
        return matchesCategory(request.category, category) && matchesQuery(searchableText, query);
      }),
    [feedRequests, category, query],
  );

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setLoadError("");
        const data = await fetchRequests();
        setFeedRequests(data.map(mapRequestToCard));
      } catch (error) {
        console.error("Failed to fetch requests:", error);
        setLoadError("Could not load requests from the server.");
      } finally {
        setIsLoading(false);
      }
    };

    loadRequests();
  }, []);

  return (
    <section id="requests" className="py-16 scroll-mt-16" style={{ backgroundColor: "#F8FAFC" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5" style={{ color: "#3B82F6" }} />
              <span className="text-sm" style={{ color: "#3B82F6", fontWeight: 600 }}>Innovative Request System</span>
            </div>
            <h2 className="text-3xl text-gray-900" style={{ fontWeight: 800, fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
              Latest User Requests
            </h2>
            <p className="mt-2" style={{ color: "#8896AB" }}>
              Buyers are looking for these items right now — be the first to offer!
            </p>
          </div>
          <button onClick={onViewAll} className="hidden sm:flex items-center gap-1.5 text-sm transition-colors hover:opacity-70 cursor-pointer" style={{ color: "#0B192C", fontWeight: 600 }}>
            View All Requests <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border px-6 py-12 text-center bg-white" style={{ borderColor: "#E5E7EB" }}>
            <p style={{ color: "#8896AB" }}>Loading requests...</p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border px-6 py-12 text-center bg-white" style={{ borderColor: "#E5E7EB" }}>
            <p style={{ color: "#0B192C", fontWeight: 700 }}>{loadError}</p>
            <p className="mt-2 text-sm" style={{ color: "#8896AB" }}>
              Make sure the backend server is running on port 5000.
            </p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-2xl border px-6 py-12 text-center bg-white" style={{ borderColor: "#E5E7EB" }}>
            <p style={{ color: "#0B192C", fontWeight: 700 }}>No requests match your search</p>
            <p className="mt-2 text-sm" style={{ color: "#8896AB" }}>
              Try another category or search term.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5"
              style={{ borderColor: "#E5E7EB" }}
            >
              <div className="p-5 pb-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs shrink-0"
                      style={{ backgroundColor: req.avatarColor, fontWeight: 700 }}
                    >
                      {req.avatar}
                    </div>
                    <div>
                      <div className="text-sm" style={{ color: "#0B192C", fontWeight: 600 }}>{req.user}</div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" style={{ color: "#8896AB" }} />
                        <span className="text-xs" style={{ color: "#8896AB" }}>{req.postedAgo}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {req.urgent && (
                      <span className="px-2 py-0.5 rounded-md text-xs" style={{ backgroundColor: "rgba(239,68,68,0.1)", color: "#EF4444", fontWeight: 600 }}>
                        Urgent
                      </span>
                    )}
                    <span className="text-xs px-2 py-0.5 rounded-md" style={{ backgroundColor: "#F1F5F9", color: "#374151" }}>
                      {req.category}
                    </span>
                  </div>
                </div>

                <h3 className="mb-2" style={{ color: "#0B192C", fontWeight: 700, fontSize: "0.95rem" }}>
                  🔍 {req.item}
                </h3>

                <p className="text-sm mb-3 leading-relaxed" style={{ color: "#6B7280" }}>
                  {expandedId === req.id ? req.description : `${req.description.slice(0, 80)}...`}
                </p>

                <div className="flex items-center gap-2 mb-4">
                  <Tag className="w-3.5 h-3.5" style={{ color: "#10B981" }} />
                  <span className="text-sm" style={{ color: "#10B981", fontWeight: 700 }}>Budget: {req.budget}</span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {req.tags.map((tag) => (
                    <span key={tag} className="text-xs px-2.5 py-1 rounded-full" style={{ backgroundColor: "#EEF2FF", color: "#4F46E5" }}>
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="px-5 py-4 border-t flex items-center justify-between" style={{ borderColor: "#F3F4F6", backgroundColor: "#FAFAFA" }}>
                <div className="flex items-center gap-1.5">
                  <div className="flex -space-x-1">
                    {Array.from({ length: Math.min(req.offersCount, 3) }).map((_, i) => (
                      <div
                        key={i}
                        className="w-5 h-5 rounded-full border-2 border-white"
                        style={{ backgroundColor: ["#6366F1", "#EC4899", "#10B981"][i] }}
                      />
                    ))}
                  </div>
                  <span className="text-xs" style={{ color: "#6B7280" }}>
                    {req.offersCount} offer{req.offersCount !== 1 ? "s" : ""}
                  </span>
                </div>
                <button
                  onClick={() => navigate(`/offer-item/${req.id}`)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm transition-all hover:opacity-90"
                  style={{ backgroundColor: "#0B192C", color: "#ffffff", fontWeight: 600 }}
                >
                  Offer Item
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        )}

        <div className="mt-10 rounded-2xl p-8 text-center border-2 border-dashed" style={{ borderColor: "#3B82F6", backgroundColor: "rgba(59,130,246,0.04)" }}>
          <div className="text-lg mb-2" style={{ color: "#0B192C", fontWeight: 700 }}>Can't find what you're looking for?</div>
          <p className="text-sm mb-5" style={{ color: "#8896AB" }}>Post a request and let sellers come to you. It's free and takes 30 seconds.</p>
          <button
            onClick={() => navigate("/request-product")}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm transition-all hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "#3B82F6", color: "#ffffff", fontWeight: 700 }}
          >
            + Post a Request
          </button>
        </div>
      </div>
    </section>
  );
}