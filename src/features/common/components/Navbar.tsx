import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Bell, LogOut, Menu, MessageSquare, Plus, Settings, User, X } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";
import { useAppContext } from "../../../shared/context/AppContext";
import { initials } from "../../../shared/lib/format";
import { fetchUnreadMessages } from "../../../shared/api/messages";

const LINKS = [
  { label: "Marketplace", to: "/marketplace" },
  { label: "Auctions", to: "/marketplace?type=auction" },
  { label: "Requests", to: "/requests" },
  { label: "How it works", to: "/#how-it-works" },
];

export function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { notifications, unreadCount, markAllRead } = useAppContext();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [messageUnread, setMessageUnread] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setBellOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || !user?.token) {
      setMessageUnread(0);
      return;
    }
    fetchUnreadMessages(user.token)
      .then((count) => {
        if (!cancelled) setMessageUnread(count);
      })
      .catch(() => {
        if (!cancelled) setMessageUnread(0);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.token, location.pathname, location.search]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const isActive = (to: string) => {
    const [path, search] = to.split("?");
    if (path === "/") return location.pathname === "/" && location.hash === "#how-it-works";
    if (location.pathname !== path) return false;
    if (!search) return location.search === "";
    return location.search.includes(search);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="mz-header">
      <div className="mz-container">
        <div className="mz-header__inner">
          <Link to="/" className="mz-brand" aria-label="Mazadly home">
            <img src="/assets/mark.png" alt="" className="mz-brand__mark" />
            <span className="mz-brand__word">
              Mazad<span>ly</span>
            </span>
          </Link>

          <nav className="mz-nav mz-hide-sm" aria-label="Main">
            {LINKS.map((link) => (
              <Link key={link.to} to={link.to} className={isActive(link.to) ? "is-active" : undefined}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mz-header__actions">
            {isAuthenticated ? (
              <>
                <Link to="/post-ad" className="mz-btn mz-btn--primary mz-btn--sm mz-hide-sm">
                  <Plus size={14} /> Sell an item
                </Link>

                <Link
                  to="/messages"
                  className="mz-btn mz-btn--ghost mz-hide-sm"
                  style={{ padding: "0 8px", height: 36, gap: 6 }}
                  aria-label={messageUnread > 0 ? `Messages, ${messageUnread} unread` : "Messages"}
                >
                  <MessageSquare size={17} />
                  {messageUnread > 0 && <span className="mz-count">{messageUnread > 9 ? "9+" : messageUnread}</span>}
                </Link>

                <div style={{ position: "relative" }} ref={menuRef}>
                  <button
                    type="button"
                    className="mz-btn mz-btn--ghost"
                    style={{ padding: "0 8px", height: 36 }}
                    aria-label="Notifications"
                    onClick={() => {
                      setBellOpen((open) => !open);
                      setMenuOpen(false);
                      if (!bellOpen && unreadCount > 0) markAllRead();
                    }}
                  >
                    <span style={{ position: "relative", display: "inline-flex" }}>
                      <Bell size={17} />
                      {unreadCount > 0 && (
                        <span
                          className="mz-num"
                          style={{
                            position: "absolute",
                            top: -6,
                            right: -8,
                            minWidth: 15,
                            height: 15,
                            padding: "0 3px",
                            borderRadius: 8,
                            background: "var(--accent)",
                            color: "#fff",
                            fontSize: 10,
                            fontWeight: 600,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      )}
                    </span>
                  </button>

                  {bellOpen && (
                    <div className="mz-menu" style={{ width: 320 }}>
                      <div
                        className="mz-micro"
                        style={{
                          padding: "4px 8px 8px",
                          borderBottom: "1px solid var(--line)",
                          marginBottom: 4,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                        }}
                      >
                        Notifications
                      </div>
                      {notifications.length === 0 ? (
                        <p className="mz-small" style={{ padding: "8px" }}>
                          Nothing yet. Bids on your listings and your own bids show up here.
                        </p>
                      ) : (
                        notifications.slice(0, 6).map((item) => (
                          <div
                            key={item.id}
                            style={{ padding: "8px", borderBottom: "1px solid var(--line)" }}
                          >
                            <div className="mz-small" style={{ color: "var(--ink)" }}>
                              {item.text}
                            </div>
                            <div className="mz-micro">{item.time}</div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    className="mz-btn mz-btn--ghost"
                    style={{ padding: "0 6px", height: 36 }}
                    onClick={() => {
                      setMenuOpen((open) => !open);
                      setBellOpen(false);
                    }}
                    aria-label="Account menu"
                  >
                    <span className="mz-avatar">{initials(user?.name)}</span>
                  </button>

                  {menuOpen && (
                    <div className="mz-menu">
                      <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--line)" }}>
                        <div className="mz-small" style={{ color: "var(--ink)", fontWeight: 500 }}>
                          {user?.name}
                        </div>
                        <div className="mz-micro">{user?.email}</div>
                      </div>
                      <button
                        type="button"
                        className="mz-menu__item"
                        onClick={() => navigate("/account")}
                      >
                        <User size={14} /> Manage account
                      </button>
                      <button
                        type="button"
                        className="mz-menu__item"
                        onClick={() => navigate("/post-ad")}
                      >
                        <Plus size={14} /> Post a listing
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          className="mz-menu__item"
                          onClick={() => navigate("/admin")}
                        >
                          <Settings size={14} /> Admin panel
                        </button>
                      )}
                      <button
                        type="button"
                        className="mz-menu__item"
                        style={{ color: "var(--danger)" }}
                        onClick={handleLogout}
                      >
                        <LogOut size={14} /> Sign out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/sign-in" className="mz-btn mz-btn--ghost mz-hide-sm">
                  Sign in
                </Link>
                <Link to="/sign-up" className="mz-btn mz-btn--primary mz-btn--sm mz-hide-sm">
                  Create account
                </Link>
              </>
            )}

            <button
              type="button"
              className="mz-btn mz-btn--ghost mz-only-sm"
              style={{ padding: "0 6px", height: 36 }}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="mz-mobile-nav">
            {LINKS.map((link) => (
              <Link key={link.to} to={link.to}>
                {link.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <Link to="/post-ad">Sell an item</Link>
                <Link to="/account">Manage account</Link>
                {isAdmin && <Link to="/admin">Admin panel</Link>}
                <button type="button" style={{ color: "var(--danger)" }} onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/sign-in">Sign in</Link>
                <Link to="/sign-up">Create account</Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
