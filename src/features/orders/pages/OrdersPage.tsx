import { useEffect, useState } from "react";
import { Link } from "react-router";
import { fetchOrders, type ApiOrder } from "../../../shared/api/orders";
import { useAuth } from "../../../shared/context/AuthContext";
import { formatDate, formatMoney } from "../../../shared/lib/format";
import { STATUS_LABEL } from "../orderCopy";

type Scope = "mine" | "selling" | "all";

// Every order this person is part of. The admin view is the only one that sees
// other people's orders, and the server refuses it to anyone without the role.
export function OrdersPage() {
  const { user, isAdmin } = useAuth();
  const [scope, setScope] = useState<Scope>("mine");
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user?.token) return;
      setLoading(true);
      setError("");
      try {
        const rows = await fetchOrders(user.token, scope);
        if (!cancelled) setOrders(rows);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your orders.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [scope, user?.token]);

  const tabs: { value: Scope; label: string }[] = [
    { value: "mine", label: "Buying" },
    { value: "selling", label: "Selling" },
    ...(isAdmin ? [{ value: "all" as Scope, label: "All orders" }] : []),
  ];

  return (
    <div className="mz-section">
      <div className="mz-container mz-stack-5">
        <div className="mz-stack-2">
          <div className="mz-eyebrow">Orders</div>
          <h1 className="mz-h1">Orders</h1>
          <p className="mz-small">
            Every order records what was agreed and where it goes. The money moves between the two
            people directly, and each side confirms its own half.
          </p>
        </div>

        <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s2)" }}>
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`mz-chip ${scope === tab.value ? "is-active" : ""}`}
              aria-pressed={scope === tab.value}
              onClick={() => setScope(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <div className="mz-error">{error}</div>}

        {loading ? (
          <p className="mz-small">Loading…</p>
        ) : orders.length === 0 ? (
          <div className="mz-empty mz-empty--tight">
            <p className="mz-small" style={{ marginBottom: "var(--s3)" }}>
              {scope === "selling"
                ? "Nobody has ordered from you yet."
                : "You have not ordered anything yet. Fixed-price listings have a buy button, and a won auction can be ordered once it closes."}
            </p>
            <Link to="/marketplace" className="mz-btn mz-btn--primary">Browse the marketplace</Link>
          </div>
        ) : (
          <div className="mz-stack-3">
            {orders.map((order) => (
              <Link key={order._id} to={`/orders/${order._id}`} className="mz-panel mz-panel--pad mz-order-row">
                <span className="mz-order-row__main">
                  <span className="mz-micro" style={{ display: "block" }}>
                    {order.kind === "auction" ? "Auction win" : "Fixed price"} · {formatDate(order.createdAt)}
                  </span>
                  <span className="mz-strong mz-order-row__title">{order.listingTitle}</span>
                  <span className="mz-micro" style={{ display: "block" }}>
                    {scope === "selling" ? "Buyer" : "Seller"} · {formatMoney(order.amount)}
                  </span>
                </span>
                <span className={`mz-state mz-order-row__status ${order.status === "received" ? "mz-state--ok" : ""}`}>
                  {STATUS_LABEL[order.status]}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
