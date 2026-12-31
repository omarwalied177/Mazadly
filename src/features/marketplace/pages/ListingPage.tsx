import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Gavel, ImageOff, MessageSquare, ShieldCheck, Star } from "lucide-react";
import {
  fetchAdById,
  fetchListings,
  getMinimumBid,
  getPrice,
  isEnded,
  placeBid,
  type ApiAd,
} from "../../../shared/api/ads";
import { useAuth } from "../../../shared/context/AuthContext";
import { startThread } from "../../../shared/api/messages";
import { formatDate, formatDateTime, formatMoney } from "../../../shared/lib/format";
import { Countdown } from "../components/Countdown";
import { ListingCard } from "../components/ListingCard";

export function ListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [ad, setAd] = useState<ApiAd | null>(null);
  const [similar, setSimilar] = useState<ApiAd[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [amount, setAmount] = useState("");
  const [bidError, setBidError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<number | null>(null);
  const [contacting, setContacting] = useState(false);
  const [contactError, setContactError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!id) {
        setLoadError("Missing listing id.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError("");
      try {
        const listing = await fetchAdById(id, user?.token);
        if (cancelled) return;
        setAd(listing);
        setAmount(String(getMinimumBid(listing)));
        setActiveImage(0);

        try {
          const related = await fetchListings({ category: listing.category, limit: 5, sort: "ending" });
          if (!cancelled) setSimilar(related.items.filter((item) => item._id !== listing._id).slice(0, 3));
        } catch {
          if (!cancelled) setSimilar([]);
        }
      } catch {
        if (!cancelled) {
          setLoadError("This listing could not be loaded. It may have been removed, or the API is offline.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const minimumBid = useMemo(() => (ad ? getMinimumBid(ad) : 0), [ad]);
  const ended = ad ? isEnded(ad) : false;
  const isAuction = ad?.listingType === "auction";

  const handleBid = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!ad || !user) return;

      const value = Number(amount);
      if (!amount.trim() || Number.isNaN(value)) {
        setBidError("Enter a bid amount.");
        return;
      }
      if (value < minimumBid) {
        setBidError(`The next valid bid is ${formatMoney(minimumBid)}.`);
        return;
      }

      setBidError("");
      setSubmitting(true);
      try {
        const response = await placeBid(ad._id, value, user.token, user.name);
        const updated = response.data?.ad;
        if (updated) {
          setAd(updated);
          setAmount(String(getMinimumBid(updated)));
        } else {
          const fresh = await fetchAdById(ad._id);
          setAd(fresh);
          setAmount(String(getMinimumBid(fresh)));
        }
        setPlaced(value);
      } catch (error) {
        setBidError(error instanceof Error ? error.message : "The bid could not be placed.");
      } finally {
        setSubmitting(false);
      }
    },
    [ad, amount, minimumBid, user],
  );

  // A thread is tied to this listing, so the seller sees what the message is about.
  const handleContact = useCallback(async () => {
    if (!ad) return;
    if (!isAuthenticated || !user?.token) {
      navigate("/sign-in", { state: { from: `/listing/${ad._id}` } });
      return;
    }
    setContacting(true);
    setContactError("");
    try {
      const thread = await startThread({ adId: ad._id }, user.token);
      navigate(`/messages/${thread.id}`);
    } catch (error) {
      setContactError(error instanceof Error ? error.message : "Could not open a conversation.");
    } finally {
      setContacting(false);
    }
  }, [ad, isAuthenticated, navigate, user]);

  if (loading) {
    return (
      <div className="mz-section">
        <div className="mz-container">
          <p className="mz-small">Loading listing…</p>
        </div>
      </div>
    );
  }

  if (!ad || loadError) {
    return (
      <div className="mz-section">
        <div className="mz-container">
          <div className="mz-empty">
            <div className="mz-h3" style={{ marginBottom: "var(--s2)" }}>
              Listing not found
            </div>
            <p className="mz-small" style={{ maxWidth: 420, margin: "0 auto var(--s4)" }}>
              {loadError}
            </p>
            <Link to="/marketplace" className="mz-btn mz-btn--secondary">
              Back to the marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const images = ad.images?.length ? ad.images : [];

  return (
    <div className="mz-section">
      <div className="mz-container">
        <div className="mz-row" style={{ justifyContent: "flex-start", marginBottom: "var(--s5)" }}>
          <Link
            to="/marketplace"
            className="mz-small"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--ink-2)" }}
          >
            <ArrowLeft size={14} /> Marketplace
          </Link>
          <span className="mz-small">/</span>
          <Link to={`/marketplace?category=${encodeURIComponent(ad.category)}`} className="mz-small">
            {ad.category}
          </Link>
        </div>

        <div className="mz-detail">
          {/* Image */}
          <div className="mz-detail__media">
            <div className="mz-gallery__main">
              {images.length > 0 ? (
                <img src={images[activeImage]} alt={ad.title} />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--ink-3)",
                  }}
                >
                  <ImageOff size={22} />
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="mz-gallery__thumbs">
                {images.map((image, index) => (
                  <button
                    key={image + index}
                    type="button"
                    className="mz-gallery__thumb"
                    aria-current={index === activeImage}
                    onClick={() => setActiveImage(index)}
                  >
                    <img src={image} alt={`${ad.title} view ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Price and actions */}
          <div className="mz-detail__panel">
            <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s3)" }}>
              <span className="mz-micro" style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}>
                {ad.category}
              </span>
              {isAuction && !ended && (
                <span className="mz-state mz-state--live">
                  <span className="mz-dot" />
                  Live auction
                </span>
              )}
              {ended && <span className="mz-state mz-state--ended">Auction closed</span>}
            </div>

            <h1 className="mz-h1" style={{ margin: "var(--s2) 0 var(--s5)" }}>
              {ad.title}
            </h1>

            <div style={{ marginBottom: "var(--s5)" }}>
              <div className="mz-micro">{isAuction ? "Current bid" : "Price"}</div>
              <div className="mz-price mz-price--lg">{formatMoney(getPrice(ad))}</div>
              {isAuction && (
                <div className="mz-small mz-num" style={{ marginTop: 2 }}>
                  {ad.bidsCount ?? 0} bid{(ad.bidsCount ?? 0) === 1 ? "" : "s"} · started at{" "}
                  {formatMoney(ad.startingBid)} · {formatMoney(ad.bidIncrement ?? 1)} increments
                </div>
              )}
            </div>

            <div className="mz-bidbox mz-stack-4">
              {isAuction ? (
                <>
                  <div className="mz-row">
                    <span className="mz-small">Time left</span>
                    <Countdown endDate={ad.auctionEndDate} format="long" />
                  </div>
                  {ad.auctionEndDate && (
                    <div className="mz-row">
                      <span className="mz-small">Closes</span>
                      <span className="mz-small mz-num">{formatDateTime(ad.auctionEndDate)}</span>
                    </div>
                  )}

                  <hr className="mz-hair" />

                  {placed !== null && (
                    <div
                      className="mz-notice"
                      style={{ borderColor: "var(--line)", background: "var(--canvas)", color: "var(--ok)" }}
                    >
                      Bid placed: {formatMoney(placed)}. You are the highest bidder right now.
                    </div>
                  )}

                  {ended ? (
                    <div className="mz-stack-3">
                      <div className="mz-row">
                        <span className="mz-small">Final price</span>
                        <span className="mz-num mz-strong">{formatMoney(ad.currentBid ?? ad.startingBid ?? 0)}</span>
                      </div>
                      <div className="mz-row">
                        <span className="mz-small">Winner</span>
                        <span className="mz-small">
                          {ad.winner ? `${ad.winner.name} at ${formatMoney(ad.winner.amount)}` : "No bids"}
                        </span>
                      </div>
                      <hr className="mz-hair" />
                      <p className="mz-small">
                        This auction closed on {formatDateTime(ad.auctionEndDate)}. Bidding is closed.
                      </p>
                      {ad.youWon && (
                        <Link to={`/checkout/${ad._id}`} className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block">
                          You won. Complete your order
                        </Link>
                      )}
                    </div>
                  ) : isAuthenticated ? (
                    <form onSubmit={handleBid} className="mz-stack-3">
                      <div>
                        <label className="mz-label" htmlFor="bid-amount">
                          Your bid (USD)
                        </label>
                        <input
                          id="bid-amount"
                          className="mz-input mz-num"
                          type="number"
                          min={minimumBid}
                          step={ad.bidIncrement || 1}
                          value={amount}
                          onChange={(event) => {
                            setAmount(event.target.value);
                            setBidError("");
                          }}
                        />
                        <div className="mz-help">Minimum accepted bid is {formatMoney(minimumBid)}.</div>
                      </div>

                      <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s2)" }}>
                        {[
                          minimumBid,
                          minimumBid + (ad.bidIncrement || 1),
                          minimumBid + (ad.bidIncrement || 1) * 2,
                        ].map((value) => (
                          <button
                            key={value}
                            type="button"
                            className="mz-chip"
                            onClick={() => {
                              setAmount(String(value));
                              setBidError("");
                            }}
                          >
                            {formatMoney(value)}
                          </button>
                        ))}
                      </div>

                      {bidError && <div className="mz-error">{bidError}</div>}

                      <button
                        type="submit"
                        className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block"
                        disabled={submitting}
                      >
                        <Gavel size={16} />
                        {submitting ? "Placing bid…" : "Place bid"}
                      </button>
                    </form>
                  ) : (
                    <div className="mz-stack-3">
                      <p className="mz-small">
                        Bidding needs an account so the seller can see who is bidding and you can track
                        your bids.
                      </p>
                      <button
                        type="button"
                        className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block"
                        onClick={() => navigate("/sign-in", { state: { from: `/listing/${ad._id}` } })}
                      >
                        Sign in to bid
                      </button>
                      <Link to="/sign-up" className="mz-small" style={{ textAlign: "center", display: "block" }}>
                        New here? <span className="mz-link">Create an account</span>
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="mz-row">
                    <span className="mz-small">Type</span>
                    <span className="mz-strong">Fixed price</span>
                  </div>
                  <hr className="mz-hair" />
                  {ad.status === "sold" ? (
                    <p className="mz-small">This item has been sold.</p>
                  ) : ad.canBuy ? (
                    <Link to={`/checkout/${ad._id}`} className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block">
                      Buy for {formatMoney(ad.fixedPrice)}
                    </Link>
                  ) : isAuthenticated ? (
                    <p className="mz-small">
                      {ad.sellerId && ad.sellerId === user?.id
                        ? "This is your own listing, so you cannot buy it."
                        : ad.sellerId
                          ? "This item is no longer available to order."
                          : "This is a sample listing with no seller behind it, so it cannot be bought."}
                    </p>
                  ) : (
                    <button
                      type="button"
                      className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block"
                      onClick={() => navigate("/sign-in", { state: { from: `/listing/${ad._id}` } })}
                    >
                      Sign in to buy
                    </button>
                  )}
                  <p className="mz-micro">
                    Ordering records the deal and the delivery details. Mazadly does not take the
                    payment: you pay the seller directly, and the order page shows how.
                  </p>
                </>
              )}
            </div>

            <div className="mz-panel mz-panel--pad" style={{ marginTop: "var(--s4)" }}>
              <div className="mz-row">
                <div>
                  <div className="mz-micro">Seller</div>
                  {ad.sellerId ? (
                    <Link to={`/seller/${ad.sellerId}`} className="mz-strong mz-link">{ad.sellerName || "Mazadly seller"}</Link>
                  ) : (
                    <div className="mz-strong">{ad.sellerName || "Mazadly seller"}</div>
                  )}
                </div>
                {typeof ad.sellerRating === "number" && (
                  <span className="mz-state mz-num">
                    <Star size={13} style={{ color: "var(--accent)" }} />
                    {ad.sellerRating.toFixed(1)}
                  </span>
                )}
              </div>

              {ad.sellerId && ad.sellerId !== user?.id && (
                <button
                  type="button"
                  className="mz-btn mz-btn--secondary mz-btn--block"
                  style={{ marginTop: "var(--s3)" }}
                  disabled={contacting}
                  onClick={handleContact}
                >
                  <MessageSquare size={15} />
                  {contacting ? "Opening…" : isAuthenticated ? "Message the seller" : "Sign in to message"}
                </button>
              )}
              {!ad.sellerId && (
                <p className="mz-micro" style={{ marginTop: "var(--s3)" }}>
                  Sample listing: there is no seller account behind it, so there is nobody to message.
                </p>
              )}
              {contactError && <div className="mz-error" style={{ marginTop: "var(--s2)" }}>{contactError}</div>}
              <hr className="mz-hair" style={{ margin: "var(--s3) 0" }} />
              <p className="mz-micro" style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                <ShieldCheck size={14} style={{ flex: "none", marginTop: 1 }} />
                {isAuction
                  ? "Every bid is validated on the server: the auction must still be open and the amount must clear the current bid plus the increment."
                  : "Listings are posted by signed-in sellers, and the seller name shown is the account that posted it."}
              </p>
            </div>
          </div>

          {/* Description and facts */}
          <div className="mz-detail__body">
            <h2 className="mz-h2" style={{ marginBottom: "var(--s3)" }}>
              About this listing
            </h2>
            <p className="mz-body" style={{ whiteSpace: "pre-line" }}>
              {ad.description}
            </p>

            <dl className="mz-spec">
              <div>
                <dt>Category</dt>
                <dd>{ad.category}</dd>
              </div>
              <div>
                <dt>Condition</dt>
                <dd>{ad.condition || "Not stated"}</dd>
              </div>
              <div>
                <dt>Listing type</dt>
                <dd>{isAuction ? "Timed auction" : "Fixed price"}</dd>
              </div>
              <div>
                <dt>Listed</dt>
                <dd>{formatDate(ad.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>

        {similar.length > 1 && (
          <div style={{ marginTop: "var(--s8)" }}>
            <div className="mz-row" style={{ marginBottom: "var(--s5)" }}>
              <h2 className="mz-h2">More in {ad.category}</h2>
              <Link
                to={`/marketplace?category=${encodeURIComponent(ad.category)}`}
                className="mz-small"
                style={{ color: "var(--ink-2)" }}
              >
                View all
              </Link>
            </div>
            <div className="mz-grid mz-grid--wide">
              {similar.map((item) => (
                <ListingCard key={item._id} ad={item} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
