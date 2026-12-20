import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, X } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";
import {
  acceptOffer,
  fetchRequestById,
  rejectOffer,
  type ApiRequest,
} from "../../../shared/api/requests";
import { formatDateTime, formatMoney } from "../../../shared/lib/format";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Declined",
};

export function RequestOffersPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const token = user?.token;

  const [request, setRequest] = useState<ApiRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await fetchRequestById(id);
      setRequest(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load that request");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function respond(offerId: string, action: "accept" | "reject") {
    if (!id || !token) return;
    setBusyId(offerId);
    setError("");
    try {
      if (action === "accept") await acceptOffer(id, offerId, token);
      else await rejectOffer(id, offerId, token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not go through");
    } finally {
      setBusyId("");
    }
  }

  const isOwner = Boolean(request?.createdBy && user?.id && request.createdBy === user.id);
  const offers = request?.offers || [];
  const pending = offers.filter((offer) => offer.status === "pending").length;

  return (
    <div className="mz-section">
      <div className="mz-container mz-container--narrow">
        <Link to="/requests" className="mz-btn mz-btn--ghost mz-btn--sm" style={{ marginBottom: "var(--s4)" }}>
          <ArrowLeft size={14} /> All requests
        </Link>

        {loading && <p className="mz-small">Loading…</p>}
        {error && <div className="mz-error">{error}</div>}

        {request && (
          <>
            <div className="mz-pagehead">
              <div>
                <div className="mz-eyebrow">Offers on your request</div>
                <h1 className="mz-h1">{request.title}</h1>
                <p className="mz-small">
                  {formatMoney(request.minBudget)} – {formatMoney(request.maxBudget)} ·{" "}
                  {offers.length} offer{offers.length === 1 ? "" : "s"} · {pending} waiting for you
                </p>
              </div>
            </div>

            {!isOwner && (
              <div className="mz-notice">
                This request belongs to another account. Only its owner can accept or decline offers.
              </div>
            )}

            {request.status !== "active" && (
              <div className="mz-notice" style={{ marginBottom: "var(--s4)" }}>
                This request is {request.status === "fulfilled" ? "fulfilled" : request.status}, so no
                further offers can be accepted.
              </div>
            )}

            {offers.length === 0 && (
              <div className="mz-empty">
                <p className="mz-small">No offers yet.</p>
                <p className="mz-micro">Sellers see this request on the board and can send one.</p>
              </div>
            )}

            {offers.length > 0 && (
              <ul className="mz-offers">
                {offers.map((offer) => (
                  <li key={offer._id} className="mz-offer">
                    <div>
                      <div className="mz-strong">{offer.sellerName || "Mazadly seller"}</div>
                      <div className="mz-micro">{formatDateTime(offer.createdAt)}</div>
                      {offer.note && <p className="mz-small" style={{ marginTop: "var(--s2)" }}>{offer.note}</p>}
                    </div>
                    <div className="mz-offer__side">
                      <div className="mz-num mz-strong">{formatMoney(offer.price)}</div>
                      <span className={`mz-state${offer.status === "accepted" ? " mz-state--ok" : ""}`}>
                        {STATUS_LABEL[offer.status] || offer.status}
                      </span>
                      {isOwner && offer.status === "pending" && request.status === "active" && (
                        <div className="mz-row" style={{ gap: "var(--s2)" }}>
                          <button
                            type="button"
                            className="mz-btn mz-btn--primary mz-btn--sm"
                            disabled={busyId === offer._id}
                            onClick={() => respond(offer._id, "accept")}
                          >
                            <Check size={14} /> Accept
                          </button>
                          <button
                            type="button"
                            className="mz-btn mz-btn--secondary mz-btn--sm"
                            disabled={busyId === offer._id}
                            onClick={() => respond(offer._id, "reject")}
                          >
                            <X size={14} /> Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
