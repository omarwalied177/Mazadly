import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Search, X } from "lucide-react";
import { fetchListings, type ApiAd, type ListingSort, type ListingType } from "../../../shared/api/ads";
import { ALL_CATEGORIES, CATEGORIES } from "../../../shared/lib/categories";
import { ListingCard } from "../components/ListingCard";

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "ending", label: "Ending soonest" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const TYPE_OPTIONS: { value: ListingType; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "auction", label: "Auctions" },
  { value: "fixed", label: "Fixed price" },
];

export function MarketplacePage() {
  const [params, setParams] = useSearchParams();

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const type = (params.get("type") as ListingType) || "all";
  const sort = (params.get("sort") as ListingSort) || "ending";

  const [searchText, setSearchText] = useState(q);
  const [items, setItems] = useState<ApiAd[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    setSearchText(q);
  }, [q]);

  const update = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params);
      Object.entries(changes).forEach(([key, value]) => {
        if (!value || value === "all" || value === ALL_CATEGORIES) next.delete(key);
        else next.set(key, value);
      });
      setParams(next, { replace: true });
    },
    [params, setParams],
  );

  const load = useCallback(
    async (nextPage: number) => {
      const id = ++requestId.current;
      if (nextPage === 1) setLoading(true);
      else setLoadingMore(true);
      setError("");

      try {
        const result = await fetchListings({
          q,
          category: category || undefined,
          type,
          sort,
          page: nextPage,
          limit: PAGE_SIZE,
        });
        if (id !== requestId.current) return;
        setItems((current) => (nextPage === 1 ? result.items : [...current, ...result.items]));
        setTotal(result.total);
        setPages(result.pages || 1);
        setPage(result.page || nextPage);
      } catch {
        if (id !== requestId.current) return;
        setError("The marketplace could not be loaded. The API or database may be offline.");
        if (nextPage === 1) {
          setItems([]);
          setTotal(0);
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [q, category, type, sort],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const hasFilters = Boolean(q || category || type !== "all");

  const heading = useMemo(() => {
    if (q) return `Results for “${q}”`;
    if (category) return category;
    if (type === "auction") return "Live auctions";
    if (type === "fixed") return "Fixed-price listings";
    return "Everything for sale";
  }, [q, category, type]);

  return (
    <div className="mz-section">
      <div className="mz-container">
        <div className="mz-stack-2" style={{ marginBottom: "var(--s5)" }}>
          <div className="mz-eyebrow">Marketplace</div>
          <h1 className="mz-h1">{heading}</h1>
          <p className="mz-small mz-num">
            {loading ? "Loading listings…" : `${total} listing${total === 1 ? "" : "s"}`}
            {total > 0 && !loading ? " · prices in USD" : ""}
          </p>
        </div>

        {/* Filters */}
        <div className="mz-stack-3" style={{ marginBottom: "var(--s6)" }}>
          <form
            className="mz-row"
            style={{ gap: "var(--s2)", flexWrap: "wrap" }}
            onSubmit={(event) => {
              event.preventDefault();
              update({ q: searchText.trim() || null });
            }}
          >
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
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search listings, e.g. camera, watch, MacBook"
                aria-label="Search listings"
              />
            </div>
            <button type="submit" className="mz-btn mz-btn--primary">
              Search
            </button>
          </form>

          <div className="mz-row" style={{ gap: "var(--s2)", flexWrap: "wrap", justifyContent: "flex-start" }}>
            {TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="mz-chip"
                aria-pressed={type === option.value}
                onClick={() => update({ type: option.value })}
              >
                {option.label}
              </button>
            ))}

            <span style={{ flex: 1 }} />

            <select
              className="mz-select"
              style={{ width: "auto", minWidth: 160 }}
              value={category}
              onChange={(event) => update({ category: event.target.value || null })}
              aria-label="Filter by category"
            >
              <option value="">{ALL_CATEGORIES}</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              className="mz-select"
              style={{ width: "auto", minWidth: 170 }}
              value={sort}
              onChange={(event) => update({ sort: event.target.value })}
              aria-label="Sort listings"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                className="mz-btn mz-btn--ghost mz-btn--sm"
                onClick={() => {
                  setSearchText("");
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                <X size={14} /> Clear
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mz-empty">
            <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
              Listings are unavailable
            </div>
            <p className="mz-small" style={{ maxWidth: 460, margin: "0 auto var(--s4)" }}>
              {error}
            </p>
            <button type="button" className="mz-btn mz-btn--secondary" onClick={() => load(1)}>
              Try again
            </button>
          </div>
        )}

        {!error && loading && (
          <div className="mz-grid">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="mz-item">
                <div className="mz-item__media" style={{ background: "var(--canvas)" }} />
                <div className="mz-item__body">
                  <div style={{ height: 12, width: "40%", background: "var(--canvas)", borderRadius: 2 }} />
                  <div style={{ height: 14, width: "85%", background: "var(--canvas)", borderRadius: 2 }} />
                  <div style={{ height: 14, width: "30%", background: "var(--canvas)", borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {!error && !loading && items.length === 0 && (
          <div className="mz-empty">
            <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
              No listings match these filters
            </div>
            <p className="mz-small" style={{ maxWidth: 440, margin: "0 auto var(--s4)" }}>
              Try a different search term or category. New listings appear here as soon as a
              seller posts one.
            </p>
            {hasFilters && (
              <button
                type="button"
                className="mz-btn mz-btn--secondary"
                onClick={() => {
                  setSearchText("");
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!error && !loading && items.length > 0 && (
          <>
            <div className="mz-grid">
              {items.map((ad) => (
                <ListingCard key={ad._id} ad={ad} />
              ))}
            </div>

            {page < pages && (
              <div style={{ display: "flex", justifyContent: "center", marginTop: "var(--s6)" }}>
                <button
                  type="button"
                  className="mz-btn mz-btn--secondary"
                  disabled={loadingMore}
                  onClick={() => load(page + 1)}
                >
                  {loadingMore ? "Loading…" : `Load more (${total - items.length} left)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
