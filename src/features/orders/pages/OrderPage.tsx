import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { fetchOrder, rateOrder, setOrderStatus, type ApiOrder, type OrderStatus } from "../../../shared/api/orders";
import { useAuth } from "../../../shared/context/AuthContext";
import { formatDateTime, formatMoney } from "../../../shared/lib/format";
import { PAYMENT_LABEL, STATUS_LABEL, nextActions, paymentLines } from "../orderCopy";

// One order, seen by the buyer, the seller or an admin. Everything on this page
// is either a fact the server sent or a status the server will accept; nothing
// here can move money.
export function OrderPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [actionError, setActionError] = useState("");
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingError, setRatingError] = useState("");

  const load = useCallback(async () => {
    if (!id || !user?.token) return;
    try {
      setOrder(await fetchOrder(user.token, id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load that order.");
    } finally {
      setLoading(false);
    }
  }, [id, user?.token]);

  useEffect(() => {
    load();
  }, [load]);

  async function move(status: OrderStatus) {
    if (!order || !user?.token) return;
    setBusy(status);
    setActionError("");
    try {
      const updated = await setOrderStatus(user.token, order._id, status);
      setOrder(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "That did not go through.");
    } finally {
      setBusy(null);
    }
  }

  async function submitRating() {
    if (!order || !user?.token) return;
    setRatingBusy(true);
    setRatingError("");
    try {
      setOrder(await rateOrder(user.token, order._id, { score, ...(comment.trim() ? { comment: comment.trim() } : {}) }));
    } catch (err) {
      setRatingError(err instanceof Error ? err.message : "That did not go through.");
    } finally {
      setRatingBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mz-section">
        <div className="mz-container"><p className="mz-small">Loading the order…</p></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-stack-4">
          <div className="mz-error">{error || "That order is not available to you."}</div>
          <Link to="/orders" className="mz-btn mz-btn--secondary"><ArrowLeft size={15} /> Back to your orders</Link>
        </div>
      </div>
    );
  }

  const isBuyer = Boolean(user?.id) && order.buyer === user?.id;
  const actions = nextActions(order, user?.id, isAdmin);
  const done = order.status === "received" || order.status === "cancelled";

  return (
    <div className="mz-section">
      <div className="mz-container mz-container--narrow mz-stack-5">
        <div className="mz-stack-2">
          <div className="mz-eyebrow">{isBuyer ? "Your purchase" : "Your sale"}</div>
          <h1 className="mz-h1">{order.listingTitle}</h1>
          <div className="mz-row">
            <span className={`mz-state ${order.status === "received" ? "mz-state--ok" : ""}`}>
              {STATUS_LABEL[order.status]}
            </span>
            <span className="mz-price">{formatMoney(order.amount)}</span>
          </div>
        </div>

        {!done && (
          <div className="mz-panel mz-panel--pad mz-stack-3">
            <h2 className="mz-h3">How the money works</h2>
            <p className="mz-small">
              Mazadly does not hold or move the money. This is between you and{" "}
              {isBuyer ? "the seller" : "the buyer"}, and the app records what happened.
            </p>
            <div className="mz-micro">{PAYMENT_LABEL[order.paymentMethod]}</div>
            <ol className="mz-stack-2" style={{ paddingLeft: 18, margin: 0 }}>
              {paymentLines(order.paymentMethod).map((line) => (
                <li key={line} className="mz-small">{line}</li>
              ))}
            </ol>
            {isBuyer && (
              <p className="mz-micro">
                Need the seller's InstaPay address? Open the conversation with them from the listing page.
              </p>
            )}
          </div>
        )}

        {actions.length > 0 && (
          <div className="mz-panel mz-panel--pad mz-stack-3">
            <h2 className="mz-h3">What happens next</h2>
            <div className="mz-stack-2">
              {actions.map((action) => (
                <button
                  key={action.status}
                  type="button"
                  className={`mz-btn ${action.primary ? "mz-btn--primary" : "mz-btn--secondary"} mz-btn--block`}
                  disabled={busy !== null}
                  onClick={() => move(action.status)}
                >
                  {busy === action.status ? "Saving…" : action.label}
                </button>
              ))}
            </div>
            {actionError && <div className="mz-error">{actionError}</div>}
            <p className="mz-micro">
              {isBuyer
                ? "Confirming receipt ends the order. If something is wrong, message the seller first."
                : "Mark it paid when the money is in your account, not when it is promised."}
            </p>
          </div>
        )}

        {done && (
          <div className="mz-panel mz-panel--pad">
            <p className="mz-small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <CheckCircle2 size={16} />
              {order.status === "received"
                ? "Both sides confirmed this order. It is finished."
                : "This order was cancelled."}
            </p>
          </div>
        )}

        {order.status === "received" && (
          <div className="mz-panel mz-panel--pad mz-stack-3">
            <h2 className="mz-h3">Rate the seller</h2>
            {order.rating?.score ? (
              <p className="mz-small">
                You rated this sale {order.rating.score} out of 5.
                {order.rating.comment ? ` "${order.rating.comment}"` : ""}
              </p>
            ) : isBuyer ? (
              <>
                <p className="mz-small">
                  It is what the next buyer reads before sending money. You can do this once.
                </p>
                <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s2)" }}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={`mz-chip ${score >= value ? "is-active" : ""}`}
                      aria-pressed={score >= value}
                      aria-label={`${value} out of 5`}
                      onClick={() => setScore(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
                <div className="mz-field">
                  <label className="mz-label" htmlFor="rating-comment">Anything to add (optional)</label>
                  <textarea
                    id="rating-comment"
                    className="mz-textarea"
                    rows={3}
                    maxLength={280}
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                  />
                </div>
                {ratingError && <div className="mz-error">{ratingError}</div>}
                <button
                  type="button"
                  className="mz-btn mz-btn--primary mz-btn--block"
                  disabled={score === 0 || ratingBusy}
                  onClick={submitRating}
                >
                  {ratingBusy ? "Saving…" : score === 0 ? "Pick a score first" : "Send the rating"}
                </button>
              </>
            ) : (
              <p className="mz-small">
                {order.rating?.score
                  ? `The buyer rated this sale ${order.rating.score} out of 5.`
                  : "The buyer has not rated this sale yet."}
              </p>
            )}
          </div>
        )}

        <div className="mz-panel mz-panel--pad mz-stack-3">
          <h2 className="mz-h3">Delivery details</h2>
          <dl className="mz-spec">
            <div><dt>Recipient</dt><dd>{order.shipping.name}</dd></div>
            <div><dt>Phone</dt><dd className="mz-num">{order.shipping.phone}</dd></div>
            <div><dt>City</dt><dd>{order.shipping.city}</dd></div>
            <div><dt>Address</dt><dd>{order.shipping.address}</dd></div>
            {order.shipping.note && (<div><dt>Note</dt><dd>{order.shipping.note}</dd></div>)}
          </dl>
          <Link to={`/listing/${order.ad}`} className="mz-small mz-link">Open the listing</Link>
        </div>

        <div className="mz-panel mz-panel--pad mz-stack-2">
          <h2 className="mz-h3">History</h2>
          {order.timeline.map((entry, index) => (
            <div key={`${entry.status}-${index}`} className="mz-row">
              <span className="mz-small">{STATUS_LABEL[entry.status]}</span>
              <span className="mz-micro mz-num">{formatDateTime(entry.at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
