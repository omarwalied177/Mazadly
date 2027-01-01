import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { fetchSeller, type ApiSeller } from "../../../shared/api/sellers";
import { formatDate } from "../../../shared/lib/format";
import { ListingCard } from "../../marketplace/components/ListingCard";

// What a stranger may know about the person they are about to pay. Everything
// here comes from the account and its finished orders; there is no rating yet,
// so none is shown.
export function SellerPage() {
  const { id } = useParams();
  const [seller, setSeller] = useState<ApiSeller | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) {
        setError("Missing seller id.");
        setLoading(false);
        return;
      }
      try {
        const data = await fetchSeller(id);
        if (!cancelled) setSeller(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load that seller.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mz-section">
        <div className="mz-container"><p className="mz-small">Loading the seller…</p></div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="mz-section">
        <div className="mz-container mz-stack-4">
          <div className="mz-error">{error || "That seller does not exist."}</div>
          <Link to="/marketplace" className="mz-btn mz-btn--secondary"><ArrowLeft size={15} /> Back to the marketplace</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mz-section">
      <div className="mz-container mz-stack-6">
        <div className="mz-stack-3">
          <div className="mz-eyebrow">Seller</div>
          <h1 className="mz-h1">{seller.name}</h1>
          <p className="mz-small">
            On Mazadly since {formatDate(seller.memberSince)}. Everything below is from their own
            account and their finished orders, not a claim they made about themselves.
          </p>
        </div>

        <div className="mz-panel mz-panel--pad">
          <dl className="mz-spec" style={{ borderTop: 0, marginTop: 0 }}>
            <div><dt>For sale now</dt><dd>{seller.activeListings}</dd></div>
            <div>
              <dt>Completed sales</dt>
              <dd>{seller.completedSales}</dd>
            </div>
            <div>
              <dt>Rating</dt>
              <dd>
                {seller.rating.average === null
                  ? "Not rated yet"
                  : `${seller.rating.average} / 5 from ${seller.rating.count} ${seller.rating.count === 1 ? "sale" : "sales"}`}
              </dd>
            </div>
          </dl>
          <p className="mz-micro">
            A sale counts here only after the buyer confirms the item arrived. An order that was paid
            but never delivered does not count.
          </p>
        </div>

        <div className="mz-stack-3">
          <h2 className="mz-h3">For sale</h2>
          {seller.listings.length === 0 ? (
            <p className="mz-small">Nothing listed right now.</p>
          ) : (
            <div className="mz-grid">
              {seller.listings.map((ad) => <ListingCard key={ad._id} ad={ad} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
