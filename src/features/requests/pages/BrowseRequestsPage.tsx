import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Search } from "lucide-react";
import { fetchRequests, mapRequestToCard, type RequestCard } from "../../../shared/api/requests";
import { CATEGORIES } from "../../../shared/lib/categories";
import { useAuth } from "../../../shared/context/AuthContext";

const CATEGORY_FILTERS = ["All", ...CATEGORIES];
const SORT_OPTIONS = ["Newest", "Oldest", "Most offers", "Urgent first"];
const PAGE_SIZE = 9;

export function BrowseRequestsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [requests, setRequests] = useState<RequestCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("Newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchRequests()
      .then((data) => setRequests(data.map(mapRequestToCard)))
      .catch(() => setError("Requests could not be loaded. The API or database may be offline."))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [query, category, sort]);

  const filtered = useMemo(() => {
    let result = [...requests];
    if (category !== "All") result = result.filter((item) => item.category === category);
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      result = result.filter((item) =>
        [item.item, item.description, item.category].join(" ").toLowerCase().includes(needle),
      );
    }
    if (sort === "Oldest") result.reverse();
    else if (sort === "Most offers") result.sort((a, b) => b.offersCount - a.offersCount);
    else if (sort === "Urgent first") result.sort((a, b) => Number(b.urgent) - Number(a.urgent));
    return result;
  }, [requests, category, query, sort]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="mz-section">
      <div className="mz-container">
        <div className="mz-stack-2" style={{ marginBottom: "var(--s5)" }}>
          <div className="mz-eyebrow">Request board</div>
          <h1 className="mz-h1">What buyers are looking for</h1>
          <p className="mz-small">
            {isLoading
              ? "Loading requests…"
              : `${filtered.length} open request${filtered.length === 1 ? "" : "s"}`}{" "}
            · buyers set a budget, sellers answer with an offer
          </p>
        </div>

        <div className="mz-stack-3" style={{ marginBottom: "var(--s5)" }}>
          <div className="mz-row" style={{ gap: "var(--s2)", flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: "1 1 260px", minWidth: 0 }}>
              <Search
                size={16}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--ink-3)",
                }}
              />
              <input
                className="mz-input"
                style={{ paddingLeft: 36 }}
                placeholder="Search requests"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search requests"
              />
            </div>
            <select
              className="mz-select"
              style={{ width: "auto", minWidth: 170 }}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sort requests"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <button type="button" className="mz-btn mz-btn--primary" onClick={() => navigate("/request-product")}>
              Post a request
            </button>
          </div>

          <div style={{ display: "flex", gap: "var(--s2)", flexWrap: "wrap" }}>
            {CATEGORY_FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                className="mz-chip"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="mz-empty">{error}</div>}

        {!error && isLoading && <p className="mz-small">Loading requests…</p>}

        {!error && !isLoading && visible.length === 0 && (
          <div className="mz-empty">
            <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
              No requests match these filters
            </div>
            <p className="mz-small" style={{ marginBottom: "var(--s4)" }}>
              Post one yourself and sellers can answer it.
            </p>
            <Link to="/request-product" className="mz-btn mz-btn--secondary">
              Post a request
            </Link>
          </div>
        )}

        {!error && !isLoading && visible.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--s4)" }}>
            {visible.map((request) => (
              <div key={request.id} className="mz-panel" style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "var(--s5)", flex: 1 }}>
                  <div className="mz-row" style={{ marginBottom: "var(--s3)" }}>
                    <span className="mz-micro">
                      {request.category} · {request.postedAgo} · {request.urgencyLabel}
                    </span>
                    {request.urgent && <span className="mz-state mz-state--live">Urgent</span>}
                  </div>

                  <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                    {request.item}
                  </div>
                  <p className="mz-small" style={{ marginBottom: "var(--s3)" }}>
                    {request.description.length > 110
                      ? `${request.description.slice(0, 110)}…`
                      : request.description}
                  </p>
                  <div className="mz-row">
                    <span className="mz-small mz-num" style={{ color: "var(--ink)" }}>
                      {request.budget}
                    </span>
                    <span className="mz-micro">
                      {request.offersCount} offer{request.offersCount === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
                <div
                  className="mz-row"
                  style={{ padding: "var(--s3) var(--s5)", borderTop: "1px solid var(--line)" }}
                >
                  <span className="mz-micro">Budget in USD</span>
                  <button
                    type="button"
                    className="mz-btn mz-btn--secondary mz-btn--sm"
                    onClick={() => {
                      // The owner reads offers here; everyone else sends one.
                      if (request.ownerId && request.ownerId === user?.id) {
                        navigate(`/requests/${request.id}/offers`);
                        return;
                      }
                      if (!isAuthenticated) {
                        navigate("/sign-in", { state: { from: `/offer-item/${request.id}` } });
                        return;
                      }
                      navigate(`/offer-item/${request.id}`);
                    }}
                  >
                    {request.ownerId && request.ownerId === user?.id
                      ? `View offers (${request.offersCount})`
                      : "Send an offer"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "center", gap: "var(--s2)", marginTop: "var(--s6)" }}>
            <button
              type="button"
              className="mz-btn mz-btn--secondary mz-btn--sm"
              disabled={page === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </button>
            <span className="mz-small mz-num" style={{ alignSelf: "center" }}>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className="mz-btn mz-btn--secondary mz-btn--sm"
              disabled={page === totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
