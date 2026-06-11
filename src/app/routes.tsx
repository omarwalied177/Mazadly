import { createBrowserRouter, Navigate } from "react-router";
import { useAuth } from "../shared/context/AuthContext";
import { Root } from "../features/common/components/Root";
import { LandingPage } from "../features/common/components/LandingPage";
import { PostAdPage } from "../features/auctions/pages/PostAdPage";
import { PlaceBidPage } from "../features/auctions/pages/PlaceBidPage";
import { RequestProductPage } from "../features/requests/pages/RequestProductPage";
import { BrowseRequestsPage } from "../features/requests/pages/BrowseRequestsPage";
import { OfferItemPage } from "../features/requests/pages/OfferItemPage";
import { SignInPage } from "../features/auth/pages/SignInPage";
import { SignUpPage } from "../features/auth/pages/SignUpPage";
import { AccountPage } from "../features/auth/pages/AccountPage";
import { AdminPanelPage } from "../features/admin/pages/AdminPanelPage";

function ProtectedRoute({ Component }: { Component: React.ComponentType }) {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace />;
  }
  return <Component />;
}

// Redirect root "/" to /home if authenticated, else /sign-in
function RootRedirect() {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/home" : "/sign-in"} replace />;
}

function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="text-6xl mb-4">🔍</div>
      <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "2rem" }}>Page Not Found</h1>
      <p className="mt-2 mb-6" style={{ color: "#8896AB" }}>The page you're looking for doesn't exist.</p>
      <a href="/" className="px-6 py-3 rounded-xl text-white text-sm" style={{ backgroundColor: "#0B192C", fontWeight: 700 }}>
        Back to Marketplace
      </a>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      // Fixed: root "/" now redirects based on auth state instead of always showing SignInPage
      { index: true, Component: RootRedirect },
      { path: "home", Component: LandingPage },
      { path: "post-ad", Component: () => <ProtectedRoute Component={PostAdPage} /> },
      { path: "place-bid/:id", Component: () => <ProtectedRoute Component={PlaceBidPage} /> },
      { path: "request-product", Component: () => <ProtectedRoute Component={RequestProductPage} /> },
      { path: "requests", Component: BrowseRequestsPage },
      { path: "offer-item/:id", Component: () => <ProtectedRoute Component={OfferItemPage} /> },
      { path: "account", Component: () => <ProtectedRoute Component={AccountPage} /> },
      { path: "sign-in", Component: SignInPage },
      { path: "sign-up", Component: SignUpPage },
      { path: "*", Component: NotFound },
    ],
  },
  // Admin panel has its own full-page layout (no Navbar/Footer)
  { path: "/admin", Component: AdminPanelPage },
]);
