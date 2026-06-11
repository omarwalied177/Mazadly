import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, Clock, Tag, Search, SlidersHorizontal } from "lucide-react";
import { fetchRequests, mapRequestToCard, type RequestCard } from "../../../shared/api/requests";

const CATEGORIES = ["All", "Electronics", "Fashion & Apparel", "Collectibles", "Art & Antiques", "Jewelry & Watches", "Other"];
const SORT_OPTIONS = ["Newest", "Oldest", "Most Offers", "Urgent First"];
const PAGE_SIZE = 9;

export function BrowseRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("Newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchRequests()
      .then((data) => setRequests(data.map(mapRequestToCard)))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let result = [...requests];

    if (category !== "All") result = result.filter((r) => r.category === category);
    if (query) result = result.filter((r) =>
      [r.item, r.description, r.category].join(" ").toLowerCase().includes(query.toLowerCase())
    );

    if (sort === "Oldest") result.reverse();
    else if (sort === "Most Offers") result.sort((a, b) => b.offersCount - a.offersCount);
    else if (sort === "Urgent First") result.sort((a, b) => Number(b.urgent) - Number(a.urgent));

    return result;
  }, [requests, category, query, sort]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [query, category, sort]);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F8FAFC" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold" style={{ color: "#0B192C" }}>Browse All Requests</h1>
          <p className="mt-1 text-sm" style={{ color: "#8896AB" }}>
            {filtered.length} request{filtered.length !== 1 ? "s" : ""} found
          </p>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#8896AB" }} />
            <input
              type="text"
              placeholder="Search requests..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm outline-none"
              style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
            />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4" style={{ color: "#8896AB" }} />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-2.5 rounded-xl border text-sm outline-none"
              style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
            >
              {SORT_OPTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className="px-4 py-1.5 rounded-full text-sm font-semibold transition-all"
              style={{
                backgroundColor: category === cat ? "#0B192C" : "#F1F5F9",
                color: category === cat ? "#ffffff" : "#374151",
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid */}
        {isLoading ? (
          <p className="text-center py-20" style={{ color: "#8896AB" }}>Loading requests...</p>
        ) : paginated.length === 0 ? (
          <p className="text-center py-20" style={{ color: "#8896AB" }}>No requests match your filters.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginated.map((req) => (
              <div key={req.id} className="bg-white rounded-2xl border overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all" style={{ borderColor: "#E5E7EB" }}>
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ backgroundColor: req.avatarColor }}>
                        {req.avatar}
                      </div>
                      <div>
                        <div className="text-sm font-semibold" style={{ color: "#0B192C" }}>{req.user}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" style={{ color: "#8896AB" }} />
                          <span className="text-xs" style={{ color: "#8896AB" }}>{req.postedAgo}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {req.urgent && <span className="px-2 py-0.5 rounded-md text-xs font-semibold" style={{ backgroundColor: "rgba(239,68,68,0.1)", color: "#EF4444" }}>Urgent</span>}
                      <span className="text-xs px-2 py-0.5 rounded-md" style={{ backgroundColor: "#F1F5F9", color: "#374151" }}>{req.category}</span>
                    </div>
                  </div>
                  <h3 className="mb-2 font-bold text-sm" style={{ color: "#0B192C" }}>🔍 {req.item}</h3>
                  <p className="text-sm mb-3 leading-relaxed" style={{ color: "#6B7280" }}>{req.description.slice(0, 100)}...</p>
                  <div className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5" style={{ color: "#10B981" }} />
                    <span className="text-sm font-bold" style={{ color: "#10B981" }}>Budget: {req.budget}</span>
                  </div>
                </div>
                <div className="px-5 py-4 border-t flex items-center justify-between" style={{ borderColor: "#F3F4F6", backgroundColor: "#FAFAFA" }}>
                  <span className="text-xs" style={{ color: "#6B7280" }}>{req.offersCount} offer{req.offersCount !== 1 ? "s" : ""}</span>
                  <button
                    onClick={() => navigate(`/offer-item/${req.id}`)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-all"
                    style={{ backgroundColor: "#0B192C", color: "#ffffff" }}
                  >
                    Offer Item <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-10">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 rounded-xl text-sm font-semibold border transition-all disabled:opacity-40"
              style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className="w-9 h-9 rounded-xl text-sm font-semibold transition-all"
                style={{
                  backgroundColor: page === p ? "#0B192C" : "#F1F5F9",
                  color: page === p ? "#ffffff" : "#374151",
                }}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 rounded-xl text-sm font-semibold border transition-all disabled:opacity-40"
              style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}