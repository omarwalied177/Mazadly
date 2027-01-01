import { createBrowserRouter, Navigate, useLocation, useParams } from "react-router";
import { useAuth } from "../shared/context/AuthContext";
import { Root } from "../features/common/components/Root";
import { LandingPage } from "../features/common/components/LandingPage";
import { MarketplacePage } from "../features/marketplace/pages/MarketplacePage";
import { ListingPage } from "../features/marketplace/pages/ListingPage";
import { SellerPage } from "../features/sellers/pages/SellerPage";
import { TermsPage } from "../features/policies/pages/TermsPage";
import { RefundsPage } from "../features/policies/pages/RefundsPage";
import { PrivacyPage } from "../features/policies/pages/PrivacyPage";
import { PostAdPage } from "../features/auctions/pages/PostAdPage";
import { RequestProductPage } from "../features/requests/pages/RequestProductPage";
import { BrowseRequestsPage } from "../features/requests/pages/BrowseRequestsPage";
import { OfferItemPage } from "../features/requests/pages/OfferItemPage";
import { SignInPage } from "../features/auth/pages/SignInPage";
import { SignUpPage } from "../features/auth/pages/SignUpPage";
import { AccountPage } from "../features/auth/pages/AccountPage";
import { AdminPanelPage } from "../features/admin/pages/AdminPanelPage";
import { MessagesPage } from "../features/messages/pages/MessagesPage";
import { CheckoutPage } from "../features/orders/pages/CheckoutPage";
import { OrderPage } from "../features/orders/pages/OrderPage";
import { OrdersPage } from "../features/orders/pages/OrdersPage";
import { RequestOffersPage } from "../features/requests/pages/RequestOffersPage";
import { Link } from "react-router";

// Only the actions that need an account are gated: bidding, posting, offering.
// Everything else (marketplace, listing detail, requests) is public.
function ProtectedRoute({ Component }: { Component: React.ComponentType }) {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { isAuthenticated } = useAuth();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Component />;
}

// Old bid URL kept alive: bidding now happens on the listing page itself.
function BidRedirect() {
  const { id } = useParams();
  return <Navigate to={id ? `/listing/${id}` : "/marketplace"} replace />;
}

function NotFound() {
  return (
    <div className="mz-section">
      <div className="mz-container">
        <div className="mz-empty">
          <div className="mz-eyebrow" style={{ marginBottom: "var(--s2)" }}>
            404
          </div>
          <h1 className="mz-h1" style={{ marginBottom: "var(--s2)" }}>
            Page not found
          </h1>
          <p className="mz-small" style={{ marginBottom: "var(--s5)" }}>
            The page you asked for does not exist. The marketplace does.
          </p>
          <Link to="/marketplace" className="mz-btn mz-btn--primary">
            Go to the marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: LandingPage },
      { path: "home", element: <Navigate to="/" replace /> },
      { path: "marketplace", Component: MarketplacePage },
      { path: "listing/:id", Component: ListingPage },
      { path: "seller/:id", Component: SellerPage },
      { path: "place-bid/:id", Component: BidRedirect },
      { path: "requests", Component: BrowseRequestsPage },
      { path: "post-ad", Component: () => <ProtectedRoute Component={PostAdPage} /> },
      { path: "request-product", Component: () => <ProtectedRoute Component={RequestProductPage} /> },
      { path: "offer-item/:id", Component: () => <ProtectedRoute Component={OfferItemPage} /> },
      { path: "requests/:id/offers", Component: () => <ProtectedRoute Component={RequestOffersPage} /> },
      { path: "account", Component: () => <ProtectedRoute Component={AccountPage} /> },
      { path: "checkout/:id", Component: () => <ProtectedRoute Component={CheckoutPage} /> },
      { path: "orders", Component: () => <ProtectedRoute Component={OrdersPage} /> },
      { path: "orders/:id", Component: () => <ProtectedRoute Component={OrderPage} /> },
      { path: "messages", Component: () => <ProtectedRoute Component={MessagesPage} /> },
      { path: "messages/:id", Component: () => <ProtectedRoute Component={MessagesPage} /> },
      { path: "terms", Component: TermsPage },
      { path: "refunds", Component: RefundsPage },
      { path: "privacy", Component: PrivacyPage },
      { path: "sign-in", Component: SignInPage },
      { path: "sign-up", Component: SignUpPage },
      { path: "*", Component: NotFound },
    ],
  },
  // The admin panel is its own full-page layout (no marketing header/footer).
  { path: "/admin", Component: AdminPanelPage },
]);
