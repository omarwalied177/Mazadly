import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, ImageOff } from "lucide-react";
import { fetchAdById, getPrice, type ApiAd } from "../../../shared/api/ads";
import { createOrder, type PaymentMethod } from "../../../shared/api/orders";
import { useAuth } from "../../../shared/context/AuthContext";
import { formatMoney } from "../../../shared/lib/format";

// Ordering an item. No money passes through this page: the buyer records what
// they agreed to buy, where it goes and how they intend to pay, and the order
// page then explains who pays whom. There is no card form because there is no
// card processor yet, and a button that pretends otherwise would be a lie.
export function CheckoutPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = user?.token;

  const [ad, setAd] = useState<ApiAd | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("instapay");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) {
        setLoadError("Missing listing id.");
        setLoading(false);
        return;
      }
      try {
        const listing = await fetchAdById(id, token);
        if (!cancelled) {
          setAd(listing);
          setName((current) => current);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Could not load that listing.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, token]);

  const price = ad ? getPrice(ad) : 0;
  const buyable = Boolean(ad && (ad.canBuy || ad.youWon));

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ad || !token) return;
    setError("");
    setSubmitting(true);
    try {
      const order = await createOrder(token, {
        adId: ad._id,
        paymentMethod,
        shipping: { name, phone, city, address, ...(note.trim() ? { note: note.trim() } : {}) },
      });
      navigate(`/orders/${order._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mz-section">
        <div className="mz-container">
          <p className="mz-small">Loading the listing…</p>
        </div>
      </div>
    );
  }

  if (loadError || !ad) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-stack-4">
          <div className="mz-error">{loadError || "That listing no longer exists."}</div>
          <Link to="/marketplace" className="mz-btn mz-btn--secondary">
            <ArrowLeft size={15} /> Back to the marketplace
          </Link>
        </div>
      </div>
    );
  }

  if (!buyable) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-stack-4">
          <h1 className="mz-h2">This item cannot be ordered</h1>
          <p className="mz-small">
            {ad.listingType === "fixed"
              ? "It has already been sold, or it is your own listing, or it is a sample listing with no seller behind it."
              : "Only the winning bidder can order an auction item, and only after the auction has ended."}
          </p>
          <Link to={`/listing/${ad._id}`} className="mz-btn mz-btn--secondary">
            <ArrowLeft size={15} /> Back to the listing
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mz-section">
      <div className="mz-container mz-container--narrow mz-stack-5">
        <div>
          <div className="mz-eyebrow">Checkout</div>
          <h1 className="mz-h1">Order {ad.title}</h1>
          <p className="mz-small">
            You are agreeing to buy this from {ad.sellerName || "the seller"} for {formatMoney(price)}.
            Mazadly records the order and the delivery details. It does not take the money.
          </p>
        </div>

        <div className="mz-panel mz-panel--pad mz-stack-3">
          <div className="mz-row">
            <div style={{ display: "flex", gap: "var(--s3)", alignItems: "center" }}>
              <div style={{ width: 64, height: 64, borderRadius: 10, overflow: "hidden", background: "var(--canvas)", flex: "none" }}>
                {ad.images?.[0] ? (
                  <img src={ad.images[0]} alt={ad.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--ink-3)" }}>
                    <ImageOff size={18} />
                  </div>
                )}
              </div>
              <div>
                <div className="mz-micro">{ad.listingType === "auction" ? "Auction win" : "Fixed price"}</div>
                <div className="mz-strong">{ad.title}</div>
              </div>
            </div>
            <div className="mz-price">{formatMoney(price)}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mz-stack-4">
          <div className="mz-panel mz-panel--pad mz-stack-3">
            <h2 className="mz-h3">How you will pay</h2>
            {([
              ["instapay", "InstaPay transfer", "Send the money from your bank app. The seller confirms it arrived."],
              ["cash_on_delivery", "Cash on delivery", "Pay the courier when the parcel reaches you."],
            ] as [PaymentMethod, string, string][]).map(([value, label, help]) => (
              <label key={value} className="mz-row" style={{ alignItems: "flex-start", cursor: "pointer" }}>
                <span style={{ display: "flex", gap: "var(--s2)", alignItems: "flex-start" }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    checked={paymentMethod === value}
                    onChange={() => setPaymentMethod(value)}
                    style={{ marginTop: 4 }}
                  />
                  <span>
                    <span className="mz-strong" style={{ display: "block" }}>{label}</span>
                    <span className="mz-help">{help}</span>
                  </span>
                </span>
              </label>
            ))}
            <p className="mz-micro">
              Card payments are not switched on. There is no card form here because there is no
              processor behind it yet.
            </p>
          </div>

          <div className="mz-panel mz-panel--pad mz-stack-3">
            <h2 className="mz-h3">Where it goes</h2>
            <div className="mz-field">
              <label className="mz-label" htmlFor="ship-name">Recipient name</label>
              <input id="ship-name" className="mz-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </div>
            <div className="mz-field">
              <label className="mz-label" htmlFor="ship-phone">Phone number</label>
              <input id="ship-phone" className="mz-input mz-num" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={24} placeholder="+20…" />
            </div>
            <div className="mz-field">
              <label className="mz-label" htmlFor="ship-city">City</label>
              <input id="ship-city" className="mz-input" value={city} onChange={(e) => setCity(e.target.value)} required maxLength={60} />
            </div>
            <div className="mz-field">
              <label className="mz-label" htmlFor="ship-address">Address</label>
              <textarea id="ship-address" className="mz-textarea" value={address} onChange={(e) => setAddress(e.target.value)} required maxLength={300} rows={3} />
            </div>
            <div className="mz-field">
              <label className="mz-label" htmlFor="ship-note">Note for the seller (optional)</label>
              <input id="ship-note" className="mz-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
            </div>
            <p className="mz-micro">
              Only you, the seller and an administrator can read these details.
            </p>
          </div>

          {error && <div className="mz-error">{error}</div>}

          <button type="submit" className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block" disabled={submitting}>
            {submitting ? "Placing the order…" : `Place the order for ${formatMoney(price)}`}
          </button>
          <p className="mz-micro">
            Nothing is charged here. You will see exactly how to pay on the next screen.
          </p>
        </form>
      </div>
    </div>
  );
}
