import { Link } from "react-router";
import { useAuth } from "../../../shared/context/AuthContext";

export function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="mz-footer">
      <div className="mz-container">
        <div className="mz-footer__grid">
          <div className="mz-footer__col">
            <div className="mz-brand" style={{ marginBottom: "var(--s3)" }}>
              <img src="/assets/mark.png" alt="" className="mz-brand__mark" />
              <span className="mz-brand__word">
                Mazad<span>ly</span>
              </span>
            </div>
            <p className="mz-small" style={{ maxWidth: 300 }}>
              A timed-auction marketplace with a request board. Sellers list items with a starting
              bid, buyers bid until the clock runs out, and anyone can post a wanted request and
              collect offers.
            </p>
          </div>

          <div className="mz-footer__col">
            <h4>Browse</h4>
            <ul>
              <li>
                <Link to="/marketplace">All listings</Link>
              </li>
              <li>
                <Link to="/marketplace?type=auction">Live auctions</Link>
              </li>
              <li>
                <Link to="/marketplace?type=fixed">Fixed price</Link>
              </li>
              <li>
                <Link to="/requests">Request board</Link>
              </li>
              <li>
                <Link to="/terms">Terms</Link>
              </li>
              <li>
                <Link to="/refunds">Returns and refunds</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy</Link>
              </li>
            </ul>
          </div>

          <div className="mz-footer__col">
            <h4>Sell</h4>
            <ul>
              <li>
                <Link to="/post-ad">Post a listing</Link>
              </li>
              <li>
                <Link to="/request-product">Post a request</Link>
              </li>
              <li>
                <Link to="/#how-it-works">How bidding works</Link>
              </li>
            </ul>
          </div>

          <div className="mz-footer__col">
            <h4>Account</h4>
            <ul>
              {isAuthenticated ? (
                <>
                  <li>
                    <Link to="/account">My account</Link>
                  </li>
                  <li>
                    <Link to="/post-ad">Sell an item</Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/sign-in">Sign in</Link>
                  </li>
                  <li>
                    <Link to="/sign-up">Create account</Link>
                  </li>
                </>
              )}
              <li>
                <Link to="/marketplace">Search listings</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mz-footer__base">
          <span>© 2026 Mazadly</span>
          <span>
            Sample listings are seeded demo data. Built with React, TypeScript, Express and MongoDB.
          </span>
        </div>
      </div>
    </footer>
  );
}
