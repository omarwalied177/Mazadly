import { useState, useEffect, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Check } from "lucide-react";
import { fetchRequestById, submitOffer, mapRequestToCard, type ApiRequest } from "../../../shared/api/requests";
import { useAuth } from "../../../shared/context/AuthContext";
import { useAppContext } from "../../../shared/context/AppContext";
import { formatMoney } from "../../../shared/lib/format";

export function OfferItemPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { addNotification } = useAppContext();

  const [request, setRequest] = useState<ApiRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user) navigate("/sign-in");
  }, [user, navigate]);

  useEffect(() => {
    if (!id) {
      setLoadError("Invalid request id.");
      setIsLoading(false);
      return;
    }

    fetchRequestById(id)
      .then((data) => setRequest(data))
      .catch(() => setLoadError("Request not found or server unavailable."))
      .finally(() => setIsLoading(false));
  }, [id]);

  const card = request ? mapRequestToCard(request, 0) : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(price);
    if (!price.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError("Please enter a valid price greater than 0.");
      return;
    }
    if (!request) return;
    setError("");
    setIsSubmitting(true);
    try {
      await submitOffer(request._id, parsedPrice, note.trim(), user!.token);
      addNotification({
        type: "success",
        text: `Your offer of ${formatMoney(parsedPrice)} on "${request.title}" was sent.`,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit offer. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-container--narrow">
          <p className="mz-small">Loading request…</p>
        </div>
      </div>
    );
  }

  if (!request || loadError) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-container--narrow">
          <div className="mz-empty">
            <h1 className="mz-h2">Request not found</h1>
            <p className="mz-small">{loadError || "This request is no longer available."}</p>
            <button type="button" className="mz-btn mz-btn--secondary" onClick={() => navigate("/requests")}>
              Back to requests
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-container--narrow">
          <div className="mz-panel mz-panel--pad">
            <div className="mz-eyebrow" style={{ marginBottom: "var(--s2)" }}>Offer sent</div>
            <h1 className="mz-h1" style={{ marginBottom: "var(--s3)" }}>Your offer is with the buyer</h1>
            <p className="mz-body" style={{ marginBottom: "var(--s2)" }}>
              You offered <strong>{formatMoney(Number(price))}</strong> on “{request.title}”.
            </p>
            <p className="mz-small" style={{ marginBottom: "var(--s5)" }}>
              The buyer sees it on their request with your name and message. If they accept it, the request
              closes and you get a notification.
            </p>
            <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s2)" }}>
              <button type="button" className="mz-btn mz-btn--primary" onClick={() => navigate("/requests")}>
                Browse more requests
              </button>
              <button type="button" className="mz-btn mz-btn--secondary" onClick={() => navigate("/messages")}>
                Messages
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mz-section">
      <div className="mz-container mz-container--narrow">
        <button type="button" className="mz-btn mz-btn--ghost mz-btn--sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={14} /> Back
        </button>

        <div className="mz-pagehead" style={{ marginTop: "var(--s4)" }}>
          <div>
            <div className="mz-eyebrow">Send an offer</div>
            <h1 className="mz-h1">Offer on “{request.title}”</h1>
            <p className="mz-small">
              {request.category} · budget {formatMoney(request.minBudget)} – {formatMoney(request.maxBudget)}
              {card?.urgent ? " · needed today" : card?.urgencyLabel ? ` · ${card.urgencyLabel.toLowerCase()}` : ""}
            </p>
          </div>
        </div>

        <div className="mz-panel mz-panel--pad" style={{ marginBottom: "var(--s4)" }}>
          <div className="mz-micro" style={{ marginBottom: "var(--s2)" }}>What they asked for</div>
          <p className="mz-body">{request.specs}</p>
        </div>

        <form onSubmit={handleSubmit} className="mz-panel mz-panel--pad mz-stack-4">
          <div>
            <label className="mz-label" htmlFor="offerPrice">
              Your price ({request.currency || "USD"})
            </label>
            <input
              id="offerPrice"
              className="mz-input mz-num"
              type="number"
              min={1}
              step={1}
              value={price}
              onChange={(e) => { setPrice(e.target.value); setError(""); }}
              placeholder={`e.g. ${request.minBudget ?? ""}`}
            />
            <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s2)", marginTop: "var(--s2)" }}>
              {[request.minBudget, Math.round((request.minBudget + request.maxBudget) / 2), request.maxBudget]
                .filter((v): v is number => v != null && !Number.isNaN(v))
                .map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="mz-chip"
                    onClick={() => { setPrice(String(v)); setError(""); }}
                  >
                    {formatMoney(v)}
                  </button>
                ))}
            </div>
          </div>

          <div>
            <label className="mz-label" htmlFor="offerNote">
              Message to the buyer <span className="mz-micro">(optional)</span>
            </label>
            <textarea
              id="offerNote"
              className="mz-textarea"
              rows={4}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What you are offering, its condition, and when you can hand it over."
            />
            <div className="mz-help" style={{ textAlign: "right" }}>{note.length}/500</div>
          </div>

          {error && <div className="mz-error">{error}</div>}

          <p className="mz-micro">
            The buyer sees your name, price and message, and can accept or decline. Accepting closes the
            request and notifies you here.
          </p>

          <button type="submit" className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block" disabled={isSubmitting}>
            <Check size={16} />
            {isSubmitting ? "Sending…" : "Send offer"}
          </button>
        </form>
      </div>
    </div>
  );
}
