import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Gavel, Search } from "lucide-react";
import { fetchListings, getPrice, type ApiAd } from "../../../shared/api/ads";
import { fetchRequests, type ApiRequest } from "../../../shared/api/requests";
import { CATEGORIES } from "../../../shared/lib/categories";
import { formatMoney, timeAgo } from "../../../shared/lib/format";
import { Countdown } from "../../marketplace/components/Countdown";
import { ListingCard } from "../../marketplace/components/ListingCard";

export function LandingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [closing, setClosing] = useState<ApiAd[]>([]);
  const [fixed, setFixed] = useState<ApiAd[]>([]);
  const [requests, setRequests] = useState<ApiRequest[]>([]);
  const [counts, setCounts] = useState({ auctions: 0, fixed: 0, requests: 0 });
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [auctions, fixedListings, requestList] = await Promise.all([
          fetchListings({ type: "auction", sort: "ending", limit: 6 }),
          fetchListings({ type: "fixed", sort: "newest", limit: 3 }),
          fetchRequests().catch(() => [] as ApiRequest[]),
        ]);
        if (cancelled) return;
        setClosing(auctions.items);
        setFixed(fixedListings.items);
        setRequests(requestList.slice(0, 3));
        setCounts({
          auctions: auctions.total,
          fixed: fixedListings.total,
          requests: requestList.length,
        });
      } catch {
        if (!cancelled) setOffline(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = closing[0];

  return (
    <>
      {/* Hero */}
      <section style={{ borderBottom: "1px solid var(--line)" }}>
        <div className="mz-container" style={{ paddingTop: "var(--s8)", paddingBottom: "var(--s8)" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 0.9fr)",
              gap: "var(--s7)",
              alignItems: "center",
            }}
            className="mz-hero-grid"
          >
            <div>
              <div className="mz-eyebrow" style={{ marginBottom: "var(--s3)" }}>
                Auction marketplace
              </div>
              <h1 className="mz-display" style={{ marginBottom: "var(--s4)" }}>
                Bid on what you want.
                <br />
                Ask for what you can't find.
              </h1>
              <p className="mz-body" style={{ maxWidth: 520, marginBottom: "var(--s5)" }}>
                Mazadly runs timed auctions: a seller lists an item with a starting bid, buyers bid
                until the clock runs out. Can't find it? Post a request with your budget and let
                sellers come to you with offers.
              </p>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  navigate(search.trim() ? `/marketplace?q=${encodeURIComponent(search.trim())}` : "/marketplace");
                }}
                style={{ display: "flex", gap: "var(--s2)", maxWidth: 520 }}
              >
                <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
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
                    placeholder="Search listings"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search listings"
                  />
                </div>
                <button type="submit" className="mz-btn mz-btn--primary">
                  Search
                </button>
              </form>

              <div style={{ display: "flex", gap: "var(--s5)", marginTop: "var(--s5)", flexWrap: "wrap" }}>
                <Link to="/marketplace" className="mz-small mz-link--quiet">
                  Browse all listings
                </Link>
                <Link to="/requests" className="mz-small mz-link--quiet">
                  See what buyers are asking for
                </Link>
              </div>
            </div>

            {/* Featured listing */}
            <div>
              {featured ? (
                <Link to={`/listing/${featured._id}`} className="mz-panel" style={{ display: "block", overflow: "hidden" }}>
                  <div style={{ position: "relative", aspectRatio: "16 / 9", background: "var(--canvas)" }}>
                    {featured.images?.[0] && (
                      <img
                        src={featured.images[0]}
                        alt={featured.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}
                    <span className="mz-badge" style={{ position: "absolute", top: 12, left: 12 }}>
                      Closing soon
                    </span>
                  </div>
                  <div style={{ padding: "var(--s4) var(--s5) var(--s5)" }}>
                    <div className="mz-micro" style={{ marginBottom: 4 }}>
                      {featured.category} · {featured.condition}
                    </div>
                    <div className="mz-h3" style={{ marginBottom: "var(--s3)" }}>
                      {featured.title}
                    </div>
                    <div className="mz-row" style={{ alignItems: "flex-end" }}>
                      <div>
                        <div className="mz-micro">Current bid</div>
                        <div className="mz-price" style={{ fontSize: 22 }}>
                          {formatMoney(getPrice(featured))}
                        </div>
                      </div>
                      <Countdown endDate={featured.auctionEndDate} />
                    </div>
                    <div className="mz-micro mz-num" style={{ marginTop: "var(--s2)" }}>
                      {featured.bidsCount ?? 0} bid{(featured.bidsCount ?? 0) === 1 ? "" : "s"} ·{" "}
                      {featured.sellerName}
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="mz-panel mz-panel--pad">
                  <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                    {loading ? "Loading the latest auctions…" : "No auctions are live right now"}
                  </div>
                  <p className="mz-small">
                    {offline
                      ? "The API did not answer, so listings cannot be shown."
                      : "New auctions appear here as soon as a seller posts one."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Counts */}
          <div
            style={{
              display: "flex",
              gap: "var(--s6)",
              marginTop: "var(--s7)",
              paddingTop: "var(--s4)",
              borderTop: "1px solid var(--line)",
              flexWrap: "wrap",
            }}
          >
            {[
              { value: counts.auctions, label: "live auctions" },
              { value: counts.fixed, label: "fixed-price listings" },
              { value: counts.requests, label: "open requests" },
            ].map((stat) => (
              <div key={stat.label}>
                <span className="mz-num" style={{ fontSize: "var(--t-20)", fontWeight: 600 }}>
                  {loading ? "—" : stat.value}
                </span>{" "}
                <span className="mz-small">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section style={{ borderBottom: "1px solid var(--line)", padding: "var(--s5) 0" }}>
        <div className="mz-container">
          <div style={{ display: "flex", gap: "var(--s2)", flexWrap: "wrap" }}>
            {CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/marketplace?category=${encodeURIComponent(category)}`}
                className="mz-chip"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Closing soon */}
      <section className="mz-section">
        <div className="mz-container">
          <div className="mz-row" style={{ marginBottom: "var(--s5)" }}>
            <div>
              <h2 className="mz-h2">Closing soon</h2>
              <p className="mz-small">Auctions ordered by how little time is left.</p>
            </div>
            <Link to="/marketplace?type=auction" className="mz-small mz-link--quiet">
              All auctions
            </Link>
          </div>

          {offline ? (
            <div className="mz-empty">
              <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                Listings are unavailable
              </div>
              <p className="mz-small" style={{ maxWidth: 420, margin: "0 auto" }}>
                The API did not answer. Once the database connection is configured, listings appear
                here.
              </p>
            </div>
          ) : loading ? (
            <div className="mz-grid">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="mz-item">
                  <div className="mz-item__media" style={{ background: "var(--canvas)" }} />
                  <div className="mz-item__body">
                    <div style={{ height: 12, width: "45%", background: "var(--canvas)", borderRadius: 2 }} />
                    <div style={{ height: 14, width: "80%", background: "var(--canvas)", borderRadius: 2 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : closing.length === 0 ? (
            <div className="mz-empty">
              <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                No live auctions
              </div>
              <p className="mz-small">Post the first one and it will show up here.</p>
            </div>
          ) : (
            <div className="mz-grid mz-grid--wide">
              {closing.map((ad) => (
                <ListingCard key={ad._id} ad={ad} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Fixed price */}
      {fixed.length > 0 && (
        <section className="mz-section--tight" style={{ background: "var(--canvas)" }}>
          <div className="mz-container">
            <div className="mz-row" style={{ marginBottom: "var(--s5)" }}>
              <div>
                <h2 className="mz-h2">Fixed price</h2>
                <p className="mz-small">Listings with a price instead of a clock.</p>
              </div>
              <Link to="/marketplace?type=fixed" className="mz-small mz-link--quiet">
                All fixed-price listings
              </Link>
            </div>
            <div className="mz-grid mz-grid--wide">
              {fixed.map((ad) => (
                <ListingCard key={ad._id} ad={ad} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Requests */}
      <section className="mz-section">
        <div className="mz-container">
          <div className="mz-row" style={{ marginBottom: "var(--s5)" }}>
            <div>
              <h2 className="mz-h2">Open requests</h2>
              <p className="mz-small">
                Buyers post what they are looking for, with a budget. Sellers answer with offers.
              </p>
            </div>
            <Link to="/requests" className="mz-small mz-link--quiet">
              All requests
            </Link>
          </div>

          {requests.length === 0 ? (
            <div className="mz-empty">
              <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                No open requests yet
              </div>
              <p className="mz-small" style={{ marginBottom: "var(--s4)" }}>
                Post one and sellers can answer with an offer.
              </p>
              <Link to="/request-product" className="mz-btn mz-btn--secondary">
                Post a request
              </Link>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "var(--s4)" }}>
              {requests.map((request) => (
                <Link key={request._id} to="/requests" className="mz-panel mz-panel--pad">
                  <div className="mz-micro" style={{ marginBottom: "var(--s2)" }}>
                    {request.category} · {timeAgo(request.createdAt)}
                  </div>
                  <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                    {request.title}
                  </div>
                  <p className="mz-small mz-clamp-3" style={{ marginBottom: "var(--s3)" }}>
                    {request.specs}
                  </p>
                  <div className="mz-row">
                    <span className="mz-small mz-num" style={{ color: "var(--ink)" }}>
                      {formatMoney(request.minBudget)} – {formatMoney(request.maxBudget)}
                    </span>
                    <span className="mz-micro">
                      {request.offersCount ?? 0} offer{(request.offersCount ?? 0) === 1 ? "" : "s"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" style={{ borderTop: "1px solid var(--line)", background: "var(--canvas)" }} className="mz-section">
        <div className="mz-container">
          <div style={{ maxWidth: 620, marginBottom: "var(--s6)" }}>
            <div className="mz-eyebrow" style={{ marginBottom: "var(--s2)" }}>
              How it works
            </div>
            <h2 className="mz-h2">Look around first. Sign in when you want to take part.</h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "var(--s6)" }}>
            {[
              {
                step: "01",
                title: "Browse without an account",
                body: "Every listing is public. Search, filter by category, open a listing and read the details before you decide anything.",
              },
              {
                step: "02",
                title: "Sign in to bid or sell",
                body: "Bidding, posting a listing and posting a request need an account, so the other side knows who they are dealing with.",
              },
              {
                step: "03",
                title: "The server checks every bid",
                body: "A bid is rejected unless the auction is still open and the amount clears the current bid plus the increment.",
              },
            ].map((item) => (
              <div key={item.step}>
                <div className="mz-micro mz-num" style={{ marginBottom: "var(--s2)", letterSpacing: "0.08em" }}>
                  {item.step}
                </div>
                <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
                  {item.title}
                </div>
                <p className="mz-small">{item.body}</p>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: "var(--s6)",
              paddingTop: "var(--s4)",
              borderTop: "1px solid var(--line)",
              display: "flex",
              gap: "var(--s5)",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <p className="mz-micro" style={{ maxWidth: 560 }}>
              React 19 and TypeScript on the front end, Express and MongoDB on the API, JWT
              sessions, bcrypt passwords, helmet, CORS allowlist and rate limits on the credential
              endpoints. Payments are not part of this build.
            </p>
            <div style={{ display: "flex", gap: "var(--s2)" }}>
              <Link to="/marketplace" className="mz-btn mz-btn--secondary">
                Browse listings <ArrowRight size={15} />
              </Link>
              <Link to="/post-ad" className="mz-btn mz-btn--primary">
                <Gavel size={15} /> Sell an item
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
