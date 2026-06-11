import { useState, useEffect, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { AlertCircle, ArrowLeft, CheckCircle, DollarSign, FileText, Shield, Tag, Clock } from "lucide-react";
import { fetchRequestById, submitOffer, mapRequestToCard, type ApiRequest } from "../../../shared/api/requests";
import { useAuth } from "../../../shared/context/AuthContext";
import { useAppContext } from "../../../shared/context/AppContext";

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

  // Redirect unauthenticated users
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
    .then((data) => {
      console.log("REQUEST DATA:", data);
      setRequest(data);
    })
    .catch((err) => {
      console.error("FETCH ERROR:", err);
      setLoadError("Request not found or server unavailable.");
    })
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
        text: `✅ Your offer of $${parsedPrice.toLocaleString()} on "${request.title}" was submitted!`,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit offer. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p style={{ color: "#8896AB" }}>Loading request...</p>
      </div>
    );
  }

  // ── Error / Not Found ────────────────────────────────────────────────────────
  if (!request || loadError) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <div className="text-6xl mb-4">🔍</div>
        <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "2rem" }}>Request Not Found</h1>
        <p className="mt-2 mb-6" style={{ color: "#8896AB" }}>{loadError || "This request is no longer available."}</p>
        <button type="button" onClick={() => navigate("/requests")} className="px-6 py-3 rounded-xl text-white text-sm border-0 cursor-pointer" style={{ backgroundColor: "#0B192C", fontWeight: 700 }}>
          Back to Requests
        </button>
      </div>
    );
  }

  // ── Success State ────────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#F8FAFC" }}>
        <div className="max-w-md w-full text-center bg-white rounded-3xl p-12 border" style={{ borderColor: "#E5E7EB" }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: "rgba(16,185,129,0.12)" }}>
            <CheckCircle className="w-10 h-10" style={{ color: "#10B981" }} />
          </div>
          <h2 className="mb-3" style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.75rem" }}>Offer Submitted!</h2>
          <p className="mb-2" style={{ color: "#8896AB", lineHeight: 1.75 }}>
            Your offer of <strong style={{ color: "#0B192C" }}>${Number(price).toLocaleString()}</strong> on{" "}
            <strong style={{ color: "#0B192C" }}>{request.title}</strong> has been sent to the buyer.
          </p>
          <p className="mb-8 text-sm" style={{ color: "#8896AB" }}>
            The buyer will review your offer and get back to you.
          </p>
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => navigate("/requests")} className="w-full py-3.5 rounded-xl text-sm text-white border-0 cursor-pointer hover:opacity-90 transition-all" style={{ backgroundColor: "#0B192C", fontWeight: 700 }}>
              Browse More Requests
            </button>
            <button type="button" onClick={() => navigate("/home")} className="w-full py-3.5 rounded-xl text-sm border cursor-pointer hover:bg-gray-50 transition-all bg-white" style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}>
              Back to Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Form ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F8FAFC" }}>
      {/* Top bar */}
      <div className="border-b bg-white" style={{ borderColor: "#E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 flex items-center gap-4">
          <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-xl border cursor-pointer bg-white hover:bg-gray-50 transition-colors" style={{ borderColor: "#E5E7EB" }}>
            <ArrowLeft className="w-5 h-5" style={{ color: "#374151" }} />
          </button>
          <div>
            <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.5rem" }}>Offer an Item</h1>
            <p className="text-sm mt-0.5" style={{ color: "#8896AB" }}>Submit your price and message to the buyer.</p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-3xl border overflow-hidden" style={{ borderColor: "#E5E7EB" }}>

          {/* Request summary card */}
          <div className="p-6 border-b" style={{ borderColor: "#F3F4F6", backgroundColor: "#FAFAFA" }}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs px-2.5 py-1 rounded-md" style={{ backgroundColor: "#F1F5F9", color: "#374151", fontWeight: 600 }}>{request.category}</span>
                  {card?.urgent && (
                    <span className="text-xs px-2.5 py-1 rounded-md" style={{ backgroundColor: "rgba(239,68,68,0.1)", color: "#EF4444", fontWeight: 600 }}>Urgent</span>
                  )}
                </div>
                <h2 className="mb-2" style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.15rem" }}>🔍 {request.title}</h2>
                <p className="text-sm leading-relaxed mb-3" style={{ color: "#6B7280" }}>{request.specs}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" style={{ color: "#10B981" }} />
                    <span style={{ color: "#10B981", fontWeight: 700 }}>
                      Budget: ${(request.minBudget ?? 0).toLocaleString()} – ${(request.maxBudget ?? 0).toLocaleString()} {request.currency}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" style={{ color: "#8896AB" }} />
                    <span style={{ color: "#8896AB" }}>{card?.postedAgo}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Price field */}
            <div>
              <label htmlFor="offerPrice" className="block text-sm mb-2" style={{ color: "#0B192C", fontWeight: 700 }}>
                Your Offer Price ({request.currency})
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#8896AB" }} />
                <input
                  id="offerPrice"
                  type="number"
                  min={1}
                  step={1}
                  value={price}
                  onChange={(e) => { setPrice(e.target.value); setError(""); }}
                  placeholder={`e.g. ${request.minBudget ?? ""}`}
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border outline-none text-sm"
                  style={{ borderColor: error ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                />
              </div>

              {/* Quick-pick suggestion buttons */}
              <div className="flex flex-wrap gap-2 mt-3">
                {[request.minBudget, Math.round((request.minBudget + request.maxBudget) / 2), request.maxBudget]
                  .filter((v): v is number => v != null && !Number.isNaN(v))
                  .map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => { setPrice(String(v)); setError(""); }}
                    className="px-3 py-1.5 rounded-full text-xs border cursor-pointer bg-white hover:bg-gray-50 transition-colors"
                    style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}
                  >
                    ${v.toLocaleString()}
                  </button>
                  ))}
              </div>
            </div>

            {/* Note field */}
            <div>
              <label htmlFor="offerNote" className="block text-sm mb-2" style={{ color: "#0B192C", fontWeight: 700 }}>
                Message to Buyer <span style={{ color: "#8896AB", fontWeight: 400 }}>(optional)</span>
              </label>
              <div className="relative">
                <FileText className="absolute left-3.5 top-3.5 w-4 h-4" style={{ color: "#8896AB" }} />
                <textarea
                  id="offerNote"
                  rows={4}
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe what you're offering, condition, availability, or anything else the buyer should know..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl border outline-none text-sm resize-none"
                  style={{ borderColor: "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                />
              </div>
              <p className="text-xs mt-1 text-right" style={{ color: "#8896AB" }}>{note.length}/500</p>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-sm" style={{ color: "#EF4444" }}>
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            {/* Trust badge */}
            <div className="flex items-start gap-3 rounded-xl p-4" style={{ backgroundColor: "rgba(59,130,246,0.06)" }}>
              <Shield className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#3B82F6" }} />
              <p className="text-sm" style={{ color: "#374151", lineHeight: 1.6 }}>
                Your offer is sent directly to the buyer. If they accept, both parties will be notified to complete the transaction securely.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl text-sm text-white border-0 cursor-pointer hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ backgroundColor: "#0B192C", fontWeight: 700 }}
            >
              <CheckCircle className="w-4 h-4" />
              {isSubmitting ? "Submitting Offer..." : "Submit Offer"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
