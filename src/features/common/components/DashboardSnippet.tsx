import { ArrowRight, Bell, Gavel, Plus, Search, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../shared/context/AuthContext";
import { useAppContext } from "../../../shared/context/AppContext";

export function DashboardSnippet() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { activeBids, notifications, myRequests, markAllRead, unreadCount, isLoadingDashboard, refreshDashboard } = useAppContext();

  if (!isAuthenticated) {
    return (
      <section className="py-16" style={{ backgroundColor: "#F8FAFC" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5" style={{ color: "#3B82F6" }} />
              <span className="text-sm" style={{ color: "#3B82F6", fontWeight: 600 }}>Your Activity</span>
            </div>
            <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
              My Dashboard
            </h2>
            <p className="mt-2" style={{ color: "#8896AB" }}>
              Track your bids, requests, and notifications in one place.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-dashed p-12 text-center" style={{ borderColor: "#D1D5DB", backgroundColor: "#fff" }}>
            <div className="text-5xl mb-4">🔐</div>
            <h3 className="mb-2" style={{ color: "#0B192C", fontWeight: 700, fontSize: "1.15rem" }}>
              Sign in to view your dashboard
            </h3>
            <p className="mb-6 text-sm" style={{ color: "#8896AB" }}>
              Create an account or sign in to see your bids, notifications, and activity.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => navigate("/sign-in")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm transition-all hover:opacity-90 cursor-pointer border-0"
                style={{ backgroundColor: "#0B192C", color: "white", fontWeight: 700 }}
              >
                Sign In
              </button>
              <button
                onClick={() => navigate("/sign-up")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm transition-all hover:opacity-90 cursor-pointer border-0"
                style={{ backgroundColor: "#F59E0B", color: "#0B192C", fontWeight: 700 }}
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const hasActivity = activeBids.length > 0 || notifications.length > 0 || myRequests.length > 0;

  return (
    <section className="py-16" style={{ backgroundColor: "#F8FAFC" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5" style={{ color: "#3B82F6" }} />
            <span className="text-sm" style={{ color: "#3B82F6", fontWeight: 600 }}>Your Activity</span>
          </div>
          <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
            My Dashboard
          </h2>
          <p className="mt-2 flex items-center gap-3" style={{ color: "#8896AB" }}>
            Track your bids, requests, and notifications in one place.
            <button
              onClick={refreshDashboard}
              disabled={isLoadingDashboard}
              className="text-xs px-3 py-1 rounded-lg border transition-colors hover:bg-gray-100 disabled:opacity-50 cursor-pointer bg-white"
              style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}
            >
              {isLoadingDashboard ? "⟳ Loading..." : "⟳ Refresh"}
            </button>
          </p>
        </div>

        {isLoadingDashboard ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: "#E5E7EB" }}>
                <div className="px-5 py-4 border-b" style={{ borderColor: "#F3F4F6" }}>
                  <div className="h-4 w-32 rounded-lg animate-pulse" style={{ backgroundColor: "#F1F5F9" }} />
                </div>
                {[1, 2, 3].map((j) => (
                  <div key={j} className="p-4 flex items-center gap-3 border-b" style={{ borderColor: "#F9FAFB" }}>
                    <div className="w-12 h-12 rounded-xl animate-pulse" style={{ backgroundColor: "#F1F5F9" }} />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-3/4 rounded animate-pulse" style={{ backgroundColor: "#F1F5F9" }} />
                      <div className="h-3 w-1/2 rounded animate-pulse" style={{ backgroundColor: "#F1F5F9" }} />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : !hasActivity ? (
          <div className="rounded-2xl border-2 border-dashed p-12 text-center" style={{ borderColor: "#D1D5DB", backgroundColor: "#fff" }}>
            <div className="text-5xl mb-4">🔨</div>
            <h3 className="mb-2" style={{ color: "#0B192C", fontWeight: 700, fontSize: "1.15rem" }}>No activity yet</h3>
            <p className="mb-6 text-sm" style={{ color: "#8896AB" }}>
              Place a bid on an auction or post a request to see your dashboard come to life.
            </p>
            <button
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm text-white transition-all hover:opacity-90 cursor-pointer border-0"
              style={{ backgroundColor: "#0B192C", fontWeight: 700 }}
            >
              Browse Auctions
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Bids */}
            <div className="lg:col-span-1 rounded-2xl border overflow-hidden bg-white" style={{ borderColor: "#E5E7EB" }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
                <div className="flex items-center gap-2">
                  <Gavel className="w-4 h-4" style={{ color: "#F59E0B" }} />
                  <span style={{ color: "#0B192C", fontWeight: 700, fontSize: "0.95rem" }}>My Active Bids</span>
                </div>
                {activeBids.length > 0 && (
                  <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs text-white" style={{ backgroundColor: "#F59E0B", fontWeight: 700 }}>
                    {activeBids.length}
                  </span>
                )}
              </div>

              {activeBids.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm" style={{ color: "#8896AB" }}>No active bids yet.</p>
                  <button onClick={() => navigate("/")} className="mt-3 text-sm cursor-pointer border-0 bg-transparent" style={{ color: "#3B82F6", fontWeight: 600 }}>
                    Browse Auctions →
                  </button>
                </div>
              ) : (
                <div className="divide-y">
                  {activeBids.slice(0, 5).map((bid) => (
                    <div key={bid.id} className="p-4 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                      <img src={bid.image} alt={bid.title} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate" style={{ color: "#0B192C", fontWeight: 600 }}>{bid.title}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-xs" style={{ color: "#8896AB" }}>My bid:</span>
                          <span className="text-xs" style={{ color: "#0B192C", fontWeight: 700 }}>${bid.myBid.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs" style={{ color: "#8896AB" }}>⏱ {bid.timeLeft}</span>
                        </div>
                      </div>
                      <div className="shrink-0">
                        <span
                          className="px-2 py-0.5 rounded-md text-xs"
                          style={{
                            backgroundColor: bid.isWinning ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                            color: bid.isWinning ? "#10B981" : "#EF4444",
                            fontWeight: 600,
                          }}
                        >
                          {bid.isWinning ? "Winning" : "Outbid"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeBids.length > 0 && (
                <div className="p-4">
                  <button
                    onClick={() => {
                      const element = document.getElementById("auctions");
                      if (element) {
                        element.scrollIntoView({ behavior: "smooth", block: "start" });
                      } else {
                        navigate("/");
                        setTimeout(() => {
                          const el = document.getElementById("auctions");
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                        }, 100);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer bg-white"
                    style={{ borderColor: "#E5E7EB", color: "#0B192C", fontWeight: 600 }}
                  >
                    View All Bids <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* My Requests — now fully dynamic */}
            <div className="lg:col-span-1 rounded-2xl border overflow-hidden bg-white" style={{ borderColor: "#E5E7EB" }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4" style={{ color: "#3B82F6" }} />
                  <span style={{ color: "#0B192C", fontWeight: 700, fontSize: "0.95rem" }}>My Requests</span>
                  {myRequests.length > 0 && (
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs text-white" style={{ backgroundColor: "#3B82F6", fontWeight: 700 }}>
                      {myRequests.length}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => navigate("/request-product")}
                  className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg cursor-pointer border-0"
                  style={{ backgroundColor: "rgba(59,130,246,0.1)", color: "#3B82F6", fontWeight: 600 }}
                >
                  <Plus className="w-3 h-3" /> New
                </button>
              </div>

              {myRequests.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="text-4xl mb-3">🔍</div>
                  <p className="text-sm mb-4" style={{ color: "#8896AB" }}>
                    Post a request and let sellers come to you with offers.
                  </p>
                  <button
                    onClick={() => navigate("/request-product")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm text-white transition-all hover:opacity-90 cursor-pointer border-0"
                    style={{ backgroundColor: "#3B82F6", fontWeight: 600 }}
                  >
                    + Post a Request
                  </button>
                </div>
              ) : (
                <div className="divide-y">
                  {myRequests.slice(0, 5).map((req) => (
                    <div key={req._id} className="p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="text-sm truncate flex-1" style={{ color: "#0B192C", fontWeight: 600 }}>{req.title}</div>
                        <span
                          className="text-xs px-2 py-0.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: req.status === "active" ? "rgba(16,185,129,0.1)" : "rgba(107,114,128,0.1)",
                            color: req.status === "active" ? "#10B981" : "#6B7280",
                            fontWeight: 600,
                          }}
                        >
                          {req.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs" style={{ color: "#8896AB" }}>
                        <span>${Number(req.minBudget).toLocaleString()} – ${Number(req.maxBudget).toLocaleString()}</span>
                        <span>·</span>
                        <span>{req.offersCount ?? 0} offer{(req.offersCount ?? 0) !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-4">
                <button
                  onClick={() => navigate("/requests")}
                  className="w-full py-2.5 rounded-xl text-sm border transition-colors hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer bg-white"
                  style={{ borderColor: "#E5E7EB", color: "#0B192C", fontWeight: 600 }}
                >
                  Browse All Requests <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Notifications & Stats */}
            <div className="lg:col-span-1 flex flex-col gap-5">
              <div className="rounded-2xl border overflow-hidden bg-white flex-1" style={{ borderColor: "#E5E7EB" }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4" style={{ color: "#8B5CF6" }} />
                    <span style={{ color: "#0B192C", fontWeight: 700, fontSize: "0.95rem" }}>Notifications</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs text-white" style={{ backgroundColor: "#EF4444", fontWeight: 700 }}>
                        {unreadCount}
                      </span>
                    )}
                    {notifications.length > 0 && (
                      <button onClick={markAllRead} className="text-xs cursor-pointer border-0 bg-transparent" style={{ color: "#8896AB" }}>
                        Mark all read
                      </button>
                    )}
                  </div>
                </div>

                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="text-4xl mb-3">🔔</div>
                    <p className="text-sm" style={{ color: "#8896AB" }}>No notifications yet. Place a bid to get started!</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {notifications.slice(0, 6).map((notif) => (
                      <div
                        key={notif.id}
                        className="p-4 flex items-start gap-3 hover:bg-gray-50 transition-colors"
                        style={{ backgroundColor: notif.read ? "transparent" : "rgba(59,130,246,0.03)" }}
                      >
                        <div
                          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          style={{
                            backgroundColor:
                              notif.type === "warning" ? "#F59E0B" :
                              notif.type === "info" ? "#3B82F6" :
                              "#10B981",
                          }}
                        />
                        <div className="flex-1">
                          <p className="text-sm leading-relaxed" style={{ color: "#374151" }}>{notif.text}</p>
                          <div className="text-xs mt-1" style={{ color: "#8896AB" }}>{notif.time}</div>
                        </div>
                        {!notif.read && (
                          <div className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ backgroundColor: "#3B82F6" }} />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border p-5 bg-white" style={{ borderColor: "#E5E7EB" }}>
                <div className="text-sm mb-4" style={{ color: "#0B192C", fontWeight: 700 }}>This Session</div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Active Bids", value: String(activeBids.length), color: "#F59E0B" },
                    { label: "Winning", value: String(activeBids.filter((b) => b.isWinning).length), color: "#10B981" },
                    { label: "My Requests", value: String(myRequests.length), color: "#3B82F6" },
                    { label: "Unread", value: String(unreadCount), color: "#EF4444" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl p-3 text-center" style={{ backgroundColor: "#F8FAFC" }}>
                      <div style={{ color: item.color, fontWeight: 800, fontSize: "1.25rem" }}>{item.value}</div>
                      <div className="text-xs mt-0.5" style={{ color: "#8896AB" }}>{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
