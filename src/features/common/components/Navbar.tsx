import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Bell, Menu, X, LogOut, Settings, User } from "lucide-react";
import { useAppContext } from "../../../shared/context/AppContext";
import { useAuth } from "../../../shared/context/AuthContext";

const navLinks = [
  { label: "Marketplace", sectionId: "marketplace" },
  { label: "Auctions", sectionId: "auctions" },
  { label: "How It Works", sectionId: "how-it-works" },
];

function scrollToSection(sectionId: string) {
  const element = document.getElementById(sectionId);
  if (element) {
    element.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();
  const { unreadCount, markAllRead, notifications } = useAppContext();
  const { user, isAdmin, isAuthenticated, logout } = useAuth();

  const handleNavClick = (sectionId: string) => {
    setMobileOpen(false);
    if (window.location.pathname !== "/home") {
      navigate({ pathname: "/home", hash: `#${sectionId}` });
      return;
    }
    scrollToSection(sectionId);
  };

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
    setShowUserMenu(false);
    if (!showNotifications && unreadCount > 0) markAllRead();
  };

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
    navigate("/sign-in");
  };

  return (
    <nav style={{ backgroundColor: "#0B192C" }} className="sticky top-0 z-50 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/home" className="flex items-center gap-2 no-underline">
            <img src="/assets/logo.jpeg" alt="Mazadly Logo" className="h-10 w-auto" />
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.sectionId)}
                className="px-4 py-2 rounded-lg text-sm transition-all cursor-pointer bg-transparent border-0"
                style={{ color: "#8896AB" }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate("/requests")}
              className="px-4 py-2 rounded-lg text-sm transition-all cursor-pointer bg-transparent border-0"
              style={{ color: "#8896AB" }}
            >
              Requests
            </button>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button onClick={handleNotificationClick} className="p-2 rounded-lg text-gray-400 hover:text-white transition-colors relative">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: "#F59E0B", color: "#0B192C" }}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border z-50" style={{ borderColor: "#E5E7EB" }}>
                  <div className="p-4 border-b" style={{ borderColor: "#F3F4F6" }}>
                    <h3 style={{ color: "#0B192C", fontWeight: 700 }}>Notifications</h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center" style={{ color: "#8896AB" }}>No notifications yet</div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className="p-4 border-b cursor-pointer transition-colors hover:bg-gray-50"
                          style={{ borderColor: "#F3F4F6", backgroundColor: notif.read ? "transparent" : "rgba(59, 130, 246, 0.05)" }}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className="w-2 h-2 rounded-full mt-2"
                              style={{ backgroundColor: notif.type === "success" ? "#10B981" : notif.type === "warning" ? "#F59E0B" : "#3B82F6" }}
                            />
                            <div className="flex-1">
                              <p className="text-sm" style={{ color: "#0B192C" }}>{notif.text}</p>
                              <p className="text-xs mt-1" style={{ color: "#8896AB" }}>{notif.time}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Auth / User Menu */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => { setShowUserMenu(!showUserMenu); setShowNotifications(false); }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl transition-colors"
                  style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
                >
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: "#F59E0B", color: "#0B192C" }}>
                    {user?.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm text-white font-semibold hidden lg:block">{user?.name}</span>
                  {isAdmin && (
                    <span className="text-xs px-1.5 py-0.5 rounded-md font-bold" style={{ backgroundColor: "#F59E0B", color: "#0B192C" }}>ADMIN</span>
                  )}
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border z-50 py-2" style={{ borderColor: "#E5E7EB" }}>
                    <div className="px-4 py-2 border-b" style={{ borderColor: "#F3F4F6" }}>
                      <div className="text-sm font-semibold" style={{ color: "#0B192C" }}>{user?.name}</div>
                      <div className="text-xs" style={{ color: "#8896AB" }}>{user?.email}</div>
                    </div>
                    <button
                      onClick={() => { setShowUserMenu(false); navigate("/account"); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 text-left"
                      style={{ color: "#0B192C" }}
                    >
                      <User className="w-4 h-4" />
                      Manage Account
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => { setShowUserMenu(false); navigate("/admin"); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 text-left"
                        style={{ color: "#0B192C" }}
                      >
                        <Settings className="w-4 h-4" />
                        Admin Panel
                      </button>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-red-50 text-left"
                      style={{ color: "#DC2626" }}
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate("/sign-in")}
                  className="px-4 py-2 rounded-lg text-sm border transition-colors"
                  style={{ borderColor: "#8896AB", color: "#8896AB" }}
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate("/sign-up")}
                  className="px-4 py-2 rounded-lg text-sm transition-all hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: "#F59E0B", color: "#0B192C", fontWeight: 700 }}
                >
                  Sign Up
                </button>
              </div>
            )}

            {/* Post Ad (only shown when authenticated) */}
            {isAuthenticated && (
              <button
                onClick={() => navigate("/post-ad")}
                className="px-4 py-2 rounded-lg text-sm transition-all hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: "#3B82F6", color: "white", fontWeight: 700 }}
              >
                Post an Ad
              </button>
            )}
          </div>

          <button className="md:hidden text-gray-400 p-2" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden py-4 border-t border-white/10 flex flex-col gap-2">
            {navLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.sectionId)}
                className="text-left px-3 py-2 text-sm rounded-lg cursor-pointer bg-transparent border-0 w-full"
                style={{ color: "#8896AB" }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setMobileOpen(false); navigate("/requests"); }}
              className="text-left px-3 py-2 text-sm rounded-lg cursor-pointer bg-transparent border-0 w-full"
              style={{ color: "#8896AB" }}
            >
              Requests
            </button>
            {isAuthenticated ? (
              <div className="flex flex-col gap-1 mt-2 border-t border-white/10 pt-2">
                <div className="px-3 py-1 text-xs" style={{ color: "#8896AB" }}>{user?.email}</div>
                <button onClick={() => { setMobileOpen(false); navigate("/account"); }} className="flex items-center gap-2 px-3 py-2 text-sm text-white w-full">
                  <User className="w-4 h-4" /> Manage Account
                </button>
                {isAdmin && (
                  <button onClick={() => { setMobileOpen(false); navigate("/admin"); }} className="flex items-center gap-2 px-3 py-2 text-sm text-white w-full">
                    <Settings className="w-4 h-4" /> Admin Panel
                  </button>
                )}
                <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 text-sm w-full" style={{ color: "#DC2626" }}>
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2 mt-2">
                <button onClick={() => { setMobileOpen(false); navigate("/sign-in"); }} className="flex-1 px-4 py-2 rounded-lg text-sm border" style={{ borderColor: "#8896AB", color: "#8896AB" }}>
                  Sign In
                </button>
                <button onClick={() => { setMobileOpen(false); navigate("/sign-up"); }} className="flex-1 px-4 py-2 rounded-lg text-sm" style={{ backgroundColor: "#F59E0B", color: "#0B192C", fontWeight: 700 }}>
                  Sign Up
                </button>
              </div>
            )}
            {isAuthenticated && (
              <button
                onClick={() => { setMobileOpen(false); navigate("/post-ad"); }}
                className="px-4 py-2 rounded-lg text-sm mt-1"
                style={{ backgroundColor: "#3B82F6", color: "white", fontWeight: 700 }}
              >
                Post an Ad
              </button>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
