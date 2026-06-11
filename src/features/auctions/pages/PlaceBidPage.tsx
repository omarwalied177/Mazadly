import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  Gavel,
  Shield,
  Star,
} from "lucide-react";
import {
  fetchAdById,
  getAdImage,
  getMinimumBid,
  getTimeLeft,
  placeBid,
  type ApiAd,
} from "../../../shared/api/ads";
import { useAppContext } from "../../../shared/context/AppContext";
import { useAuth } from "../../../shared/context/AuthContext";

export function PlaceBidPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  // Fixed: removed non-existent bidderName from useAppContext
  const { addOrUpdateBid, addNotification } = useAppContext();
  const { user } = useAuth();
  const [auction, setAuction] = useState<ApiAd | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [placedAmount, setPlacedAmount] = useState(0);

  // Redirect to sign-in if not authenticated
  useEffect(() => {
    if (!user) {
      navigate("/sign-in");
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!id) { setLoadError("Invalid item id."); setIsLoading(false); return; }
    const loadAuction = async () => {
      try {
        setLoadError("");
        const data = await fetchAdById(id);
        setAuction(data);
      } catch (fetchError) {
        console.error("Failed to fetch item:", fetchError);
        setLoadError("Item not found or server unavailable.");
      } finally {
        setIsLoading(false);
      }
    };
    loadAuction();
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <p style={{ color: "#8896AB" }}>Loading auction...</p>
      </div>
    );
  }

  if (!auction || loadError) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <div className="text-6xl mb-4">🔍</div>
        <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "2rem" }}>Item Not Found</h1>
        <p className="mt-2 mb-6" style={{ color: "#8896AB" }}>{loadError || "This listing is no longer available."}</p>
        <button type="button" onClick={() => navigate("/")} className="px-6 py-3 rounded-xl text-white text-sm cursor-pointer border-0" style={{ backgroundColor: "#0B192C", fontWeight: 700 }}>
          Back to Marketplace
        </button>
      </div>
    );
  }

  const minimumBid = getMinimumBid(auction);
  const bidIncrement = auction.bidIncrement || 1;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(bidAmount);
    if (!bidAmount.trim() || Number.isNaN(amount)) { setError("Enter a valid bid amount."); return; }
    if (amount < minimumBid) { setError(`Your bid must be at least $${minimumBid.toLocaleString()}.`); return; }
    setError("");
    setIsSubmitting(true);
    try {
      // Use user's name as bidderName and token for authorization
      const bidderName = user?.name;
      const token = user?.token ?? "";
      const response = await placeBid(auction._id, amount, token, bidderName);
      const updatedAd = response.data?.ad ?? auction;
      setAuction(updatedAd);
      setPlacedAmount(amount);

      const tl = getTimeLeft(updatedAd.auctionEndDate);
      const timeLeft = tl.h > 0 ? `${tl.h}h ${tl.m}m` : `${tl.m}m ${tl.s}s`;

      addOrUpdateBid({
        id: Math.random().toString(36).slice(2),
        adId: updatedAd._id,
        title: updatedAd.title,
        image: getAdImage(updatedAd),
        myBid: amount,
        currentBid: updatedAd.currentBid ?? amount,
        isWinning: true,
        timeLeft,
        auctionEndDate: updatedAd.auctionEndDate,
      });

      addNotification({
        type: "success",
        text: `🎉 Your bid of $${amount.toLocaleString()} on "${updatedAd.title}" was placed successfully!`,
      });

      setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Failed to place bid.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#F8FAFC" }}>
        <div className="max-w-md w-full text-center bg-white rounded-3xl p-12 border" style={{ borderColor: "#E5E7EB" }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: "rgba(245,158,11,0.12)" }}>
            <Gavel className="w-10 h-10" style={{ color: "#F59E0B" }} />
          </div>
          <h2 className="mb-3" style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.75rem" }}>Bid Placed!</h2>
          <p className="mb-6" style={{ color: "#8896AB", lineHeight: 1.75 }}>
            Your bid of <strong style={{ color: "#0B192C" }}>${placedAmount.toLocaleString()}</strong> on{" "}
            <strong style={{ color: "#0B192C" }}>{auction.title}</strong> has been saved. Funds are held in Mazadly Escrow until the auction ends.
          </p>
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => navigate("/")} className="w-full py-3.5 rounded-xl text-sm text-white transition-all hover:opacity-90 cursor-pointer border-0" style={{ backgroundColor: "#0B192C", fontWeight: 700 }}>
              Back to Marketplace
            </button>
            <button type="button" onClick={() => { setSubmitted(false); setBidAmount(String(getMinimumBid(auction))); }} className="w-full py-3.5 rounded-xl text-sm border transition-all hover:bg-gray-50 cursor-pointer bg-white" style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}>
              Place Another Bid
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F8FAFC" }}>
      <div className="border-b bg-white" style={{ borderColor: "#E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 flex items-center gap-4">
          <button type="button" onClick={() => navigate("/")} className="p-2 rounded-xl border transition-colors hover:bg-gray-50 cursor-pointer bg-white" style={{ borderColor: "#E5E7EB" }}>
            <ArrowLeft className="w-5 h-5" style={{ color: "#374151" }} />
          </button>
          <div>
            <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.5rem" }}>Place a Bid</h1>
            <p className="text-sm mt-0.5" style={{ color: "#8896AB" }}>Secure your offer with Mazadly Escrow protection.</p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-3xl border overflow-hidden" style={{ borderColor: "#E5E7EB" }}>
          <div className="md:flex">
            <img src={getAdImage(auction)} alt={auction.title} className="w-full md:w-72 h-56 md:h-auto object-cover" />
            <div className="p-6 flex-1">
              <span className="inline-block px-2.5 py-1 rounded-lg text-xs mb-3" style={{ backgroundColor: "#F1F5F9", color: "#374151", fontWeight: 600 }}>{auction.category}</span>
              <h2 className="mb-2" style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.35rem" }}>{auction.title}</h2>
              <div className="flex items-center gap-2 text-sm mb-4" style={{ color: "#8896AB" }}>
                <span>Seller: {auction.sellerName || "Mazadly Seller"}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5" style={{ color: "#F59E0B" }} />
                  {auction.sellerRating || 4.8}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl p-4" style={{ backgroundColor: "#F8FAFC" }}>
                  <div className="text-xs mb-1" style={{ color: "#8896AB" }}>Current Bid</div>
                  <div style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.5rem" }}>${(auction.currentBid ?? auction.startingBid ?? 0).toLocaleString()}</div>
                </div>
                <div className="rounded-xl p-4" style={{ backgroundColor: "#F8FAFC" }}>
                  <div className="text-xs mb-1" style={{ color: "#8896AB" }}>Minimum Next Bid</div>
                  <div style={{ color: "#F59E0B", fontWeight: 800, fontSize: "1.5rem" }}>${minimumBid.toLocaleString()}</div>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 border-t" style={{ borderColor: "#F3F4F6" }}>
            <label htmlFor="bidAmount" className="block text-sm mb-2" style={{ color: "#0B192C", fontWeight: 700 }}>Your Bid (USD)</label>
            <div className="relative mb-3">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#8896AB" }}>$</span>
              <input
                id="bidAmount"
                type="number"
                min={minimumBid}
                step={bidIncrement}
                value={bidAmount}
                onChange={(event) => { setBidAmount(event.target.value); setError(""); }}
                placeholder={String(minimumBid)}
                className="w-full pl-8 pr-4 py-3.5 rounded-xl border outline-none text-sm"
                style={{ borderColor: error ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
              />
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {[minimumBid, minimumBid + bidIncrement, minimumBid + bidIncrement * 2].map((amount) => (
                <button key={amount} type="button" onClick={() => { setBidAmount(String(amount)); setError(""); }} className="px-3 py-1.5 rounded-full text-xs border cursor-pointer bg-white" style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}>
                  ${amount.toLocaleString()}
                </button>
              ))}
            </div>

            {error && (
              <div className="flex items-center gap-2 mb-4 text-sm" style={{ color: "#EF4444" }}>
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <div className="flex items-start gap-3 rounded-xl p-4 mb-6" style={{ backgroundColor: "rgba(16,185,129,0.08)" }}>
              <Shield className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#10B981" }} />
              <p className="text-sm" style={{ color: "#374151", lineHeight: 1.6 }}>
                Your payment is held in escrow until you confirm receipt. You can raise your bid anytime before the auction ends.
              </p>
            </div>

            <button type="submit" disabled={isSubmitting} className="w-full py-3.5 rounded-xl text-sm text-white transition-all hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer border-0 disabled:opacity-60" style={{ backgroundColor: "#0B192C", fontWeight: 700 }}>
              <Gavel className="w-4 h-4" />
              {isSubmitting ? "Placing Bid..." : "Confirm Bid"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
