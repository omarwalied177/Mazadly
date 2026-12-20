import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import {
  LayoutDashboard, Package, Gavel, FileText, Users,
  Trash2, Edit, X, Check, ChevronLeft, RefreshCw,
  TrendingUp, AlertCircle
} from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type Tab = "stats" | "ads" | "bids" | "requests" | "users";

function useAdminFetch<T>(endpoint: string, token: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/admin/${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setData(json.data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [endpoint, token]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load };
}

async function adminDelete(endpoint: string, token: string) {
  const res = await fetch(`${API}/admin/${endpoint}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message);
}

async function adminUpdate(endpoint: string, body: object, token: string) {
  const res = await fetch(`${API}/admin/${endpoint}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message);
  return json.data;
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-2xl border p-6 flex items-center gap-4" style={{ borderColor: "var(--line)" }}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + "15" }}>
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
      <div>
        <div className="text-2xl font-bold" style={{ color: "var(--ink)" }}>{value}</div>
        <div className="text-sm" style={{ color: "var(--ink-3)" }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Confirm Delete Dialog ─────────────────────────────────────────────────────

function ConfirmDialog({ msg, onConfirm, onCancel }: { msg: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
      <div className="bg-white rounded-2xl p-6 w-80 shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="w-6 h-6" style={{ color: "var(--danger)" }} />
          <h3 className="font-bold" style={{ color: "var(--ink)" }}>Confirm Delete</h3>
        </div>
        <p className="text-sm mb-6" style={{ color: "var(--ink-3)" }}>{msg}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2 rounded-xl border text-sm font-semibold" style={{ borderColor: "var(--line)", color: "var(--ink-3)" }}>
            Cancel
          </button>
          <button onClick={onConfirm} className="flex-1 py-2 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: "var(--danger)" }}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Stats Tab ────────────────────────────────────────────────────────────────

function StatsTab({ token }: { token: string }) {
  const { data, loading } = useAdminFetch<{
    totalAds: number; activeAds: number; totalBids: number; totalRequests: number; totalUsers: number;
  }>("stats", token);

  if (loading) return <div className="text-center py-12 text-gray-400">Loading stats...</div>;
  if (!data) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <StatCard label="Total Ads" value={data.totalAds} icon={Package} color="var(--ink-2)" />
      <StatCard label="Active Ads" value={data.activeAds} icon={TrendingUp} color="var(--ok)" />
      <StatCard label="Total Bids" value={data.totalBids} icon={Gavel} color="var(--accent)" />
      <StatCard label="Requests" value={data.totalRequests} icon={FileText} color="var(--ink-2)" />
      <StatCard label="Users" value={data.totalUsers} icon={Users} color="var(--ink)" />
    </div>
  );
}

// ─── Ads Tab ──────────────────────────────────────────────────────────────────

function AdsTab({ token }: { token: string }) {
  const { data: ads, loading, error, reload } = useAdminFetch<any[]>("ads", token);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [actionError, setActionError] = useState("");

  const handleDelete = async (id: string) => {
    try {
      await adminDelete(`ads/${id}`, token);
      setConfirm(null);
      reload();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const handleStatusUpdate = async (id: string) => {
    try {
      await adminUpdate(`ads/${id}`, { status: editStatus }, token);
      setEditId(null);
      reload();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Update failed");
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Loading ads...</div>;
  if (error) return <div className="text-center py-12 text-red-500">{error}</div>;

  return (
    <div>
      {actionError && (
        <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ backgroundColor: "var(--canvas)", color: "var(--danger)" }}>
          {actionError}
        </div>
      )}
      {confirm && (
        <ConfirmDialog
          msg="Are you sure you want to delete this ad? All related bids will also be deleted."
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
      <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead style={{ backgroundColor: "var(--canvas)" }}>
            <tr>
              {["Title", "Category", "Type", "Status", "Seller", "Created", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-semibold" style={{ color: "var(--ink-3)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(ads || []).map((ad) => (
              <tr key={ad._id} className="border-t" style={{ borderColor: "var(--canvas)" }}>
                <td className="px-4 py-3 max-w-[160px] truncate font-medium" style={{ color: "var(--ink)" }}>{ad.title}</td>
                <td className="px-4 py-3" style={{ color: "var(--ink-3)" }}>{ad.category}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 rounded-lg text-xs font-semibold" style={{
                    backgroundColor: ad.listingType === "auction" ? "var(--canvas)" : "var(--canvas)",
                    color: ad.listingType === "auction" ? "var(--warn)" : "var(--ink-2)",
                  }}>{ad.listingType}</span>
                </td>
                <td className="px-4 py-3">
                  {editId === ad._id ? (
                    <div className="flex items-center gap-2">
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="text-xs border rounded-lg px-2 py-1 outline-none"
                        style={{ borderColor: "var(--line)" }}
                      >
                        <option value="active">active</option>
                        <option value="sold">sold</option>
                        <option value="expired">expired</option>
                      </select>
                      <button onClick={() => handleStatusUpdate(ad._id)} className="text-green-600"><Check className="w-4 h-4" /></button>
                      <button onClick={() => setEditId(null)} className="text-gray-400"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <span className="px-2 py-1 rounded-lg text-xs font-semibold" style={{
                      backgroundColor: ad.status === "active" ? "var(--canvas)" : "var(--canvas)",
                      color: ad.status === "active" ? "var(--ok)" : "var(--ink-3)",
                    }}>{ad.status}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>{ad.sellerName}</td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>{new Date(ad.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setEditId(ad._id); setEditStatus(ad.status); }}
                      className="p-1.5 rounded-lg hover:bg-gray-100"
                      title="Edit status"
                    ><Edit className="w-4 h-4" style={{ color: "var(--ink-2)" }} /></button>
                    <button
                      onClick={() => setConfirm(ad._id)}
                      className="p-1.5 rounded-lg hover:bg-red-50"
                      title="Delete"
                    ><Trash2 className="w-4 h-4" style={{ color: "var(--danger)" }} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(ads || []).length === 0 && (
          <div className="text-center py-8 text-gray-400">No ads found</div>
        )}
      </div>
    </div>
  );
}

// ─── Bids Tab ─────────────────────────────────────────────────────────────────

function BidsTab({ token }: { token: string }) {
  const { data: bids, loading, error, reload } = useAdminFetch<any[]>("bids", token);
  const [confirm, setConfirm] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    try {
      await adminDelete(`bids/${id}`, token);
      setConfirm(null);
      reload();
    } catch { /* ignore */ }
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Loading bids...</div>;
  if (error) return <div className="text-center py-12 text-red-500">{error}</div>;

  return (
    <div>
      {confirm && (
        <ConfirmDialog
          msg="Delete this bid permanently?"
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
      <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead style={{ backgroundColor: "var(--canvas)" }}>
            <tr>
              {["Ad Title", "Bidder", "Amount", "Date", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-semibold" style={{ color: "var(--ink-3)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(bids || []).map((bid) => (
              <tr key={bid._id} className="border-t" style={{ borderColor: "var(--canvas)" }}>
                <td className="px-4 py-3 max-w-[160px] truncate font-medium" style={{ color: "var(--ink)" }}>
                  {bid.ad?.title || "Deleted Ad"}
                </td>
                <td className="px-4 py-3" style={{ color: "var(--ink-3)" }}>{bid.bidderName}</td>
                <td className="px-4 py-3 font-semibold" style={{ color: "var(--ok)" }}>${bid.amount}</td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>{new Date(bid.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <button onClick={() => setConfirm(bid._id)} className="p-1.5 rounded-lg hover:bg-red-50">
                    <Trash2 className="w-4 h-4" style={{ color: "var(--danger)" }} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(bids || []).length === 0 && <div className="text-center py-8 text-gray-400">No bids found</div>}
      </div>
    </div>
  );
}

// ─── Requests Tab ─────────────────────────────────────────────────────────────

function RequestsTab({ token }: { token: string }) {
  const { data: requests, loading, error, reload } = useAdminFetch<any[]>("requests", token);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState("");

  const handleDelete = async (id: string) => {
    try { await adminDelete(`requests/${id}`, token); setConfirm(null); reload(); } catch { /* ignore */ }
  };
  const handleStatusUpdate = async (id: string) => {
    try { await adminUpdate(`requests/${id}`, { status: editStatus }, token); setEditId(null); reload(); } catch { /* ignore */ }
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Loading requests...</div>;
  if (error) return <div className="text-center py-12 text-red-500">{error}</div>;

  return (
    <div>
      {confirm && (
        <ConfirmDialog
          msg="Delete this request permanently?"
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
      <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead style={{ backgroundColor: "var(--canvas)" }}>
            <tr>
              {["Title", "Category", "Budget", "Status", "Date", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-semibold" style={{ color: "var(--ink-3)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(requests || []).map((req) => (
              <tr key={req._id} className="border-t" style={{ borderColor: "var(--canvas)" }}>
                <td className="px-4 py-3 max-w-[160px] truncate font-medium" style={{ color: "var(--ink)" }}>{req.title}</td>
                <td className="px-4 py-3" style={{ color: "var(--ink-3)" }}>{req.category}</td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>${req.minBudget}–${req.maxBudget}</td>
                <td className="px-4 py-3">
                  {editId === req._id ? (
                    <div className="flex items-center gap-2">
                      <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="text-xs border rounded-lg px-2 py-1 outline-none" style={{ borderColor: "var(--line)" }}>
                        <option value="active">active</option>
                        <option value="fulfilled">fulfilled</option>
                        <option value="closed">closed</option>
                      </select>
                      <button onClick={() => handleStatusUpdate(req._id)} className="text-green-600"><Check className="w-4 h-4" /></button>
                      <button onClick={() => setEditId(null)} className="text-gray-400"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <span className="px-2 py-1 rounded-lg text-xs font-semibold" style={{
                      backgroundColor: req.status === "active" ? "var(--canvas)" : "var(--canvas)",
                      color: req.status === "active" ? "var(--ok)" : "var(--ink-3)",
                    }}>{req.status}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>{new Date(req.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setEditId(req._id); setEditStatus(req.status); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                      <Edit className="w-4 h-4" style={{ color: "var(--ink-2)" }} />
                    </button>
                    <button onClick={() => setConfirm(req._id)} className="p-1.5 rounded-lg hover:bg-red-50">
                      <Trash2 className="w-4 h-4" style={{ color: "var(--danger)" }} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(requests || []).length === 0 && <div className="text-center py-8 text-gray-400">No requests found</div>}
      </div>
    </div>
  );
}

// ─── Users Tab ────────────────────────────────────────────────────────────────

function UsersTab({ token, currentUserId }: { token: string; currentUserId: string }) {
  const { data: users, loading, error, reload } = useAdminFetch<any[]>("users", token);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<"user" | "admin">("user");

  const handleDelete = async (id: string) => {
    try { await adminDelete(`users/${id}`, token); setConfirm(null); reload(); } catch { /* ignore */ }
  };
  const handleRoleUpdate = async (id: string) => {
    try { await adminUpdate(`users/${id}`, { role: editRole }, token); setEditId(null); reload(); } catch { /* ignore */ }
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Loading users...</div>;
  if (error) return <div className="text-center py-12 text-red-500">{error}</div>;

  return (
    <div>
      {confirm && (
        <ConfirmDialog
          msg="Delete this user permanently?"
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
      <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead style={{ backgroundColor: "var(--canvas)" }}>
            <tr>
              {["Name", "Email", "Role", "Status", "Joined", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-semibold" style={{ color: "var(--ink-3)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(users || []).map((u) => (
              <tr key={u._id} className="border-t" style={{ borderColor: "var(--canvas)" }}>
                <td className="px-4 py-3 font-medium" style={{ color: "var(--ink)" }}>
                  {u.name} {u._id === currentUserId && <span className="text-xs text-blue-500">(you)</span>}
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>{u.email}</td>
                <td className="px-4 py-3">
                  {editId === u._id ? (
                    <div className="flex items-center gap-2">
                      <select value={editRole} onChange={(e) => setEditRole(e.target.value as "user" | "admin")} className="text-xs border rounded-lg px-2 py-1 outline-none" style={{ borderColor: "var(--line)" }}>
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                      <button onClick={() => handleRoleUpdate(u._id)} className="text-green-600"><Check className="w-4 h-4" /></button>
                      <button onClick={() => setEditId(null)} className="text-gray-400"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <span className="px-2 py-1 rounded-lg text-xs font-semibold" style={{
                      backgroundColor: u.role === "admin" ? "var(--canvas)" : "var(--canvas)",
                      color: u.role === "admin" ? "var(--ink-2)" : "var(--ink-3)",
                    }}>{u.role}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 rounded-lg text-xs font-semibold" style={{
                    backgroundColor: u.isActive ? "var(--canvas)" : "var(--canvas)",
                    color: u.isActive ? "var(--ok)" : "var(--danger)",
                  }}>{u.isActive ? "active" : "inactive"}</span>
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-3)" }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setEditId(u._id); setEditRole(u.role); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                      <Edit className="w-4 h-4" style={{ color: "var(--ink-2)" }} />
                    </button>
                    {u._id !== currentUserId && (
                      <button onClick={() => setConfirm(u._id)} className="p-1.5 rounded-lg hover:bg-red-50">
                        <Trash2 className="w-4 h-4" style={{ color: "var(--danger)" }} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(users || []).length === 0 && <div className="text-center py-8 text-gray-400">No users found</div>}
      </div>
    </div>
  );
}

// ─── Main Admin Panel ─────────────────────────────────────────────────────────

export function AdminPanelPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("stats");

  useEffect(() => {
    if (!isAdmin) navigate("/", { replace: true });
  }, [isAdmin, navigate]);

  if (!user || !isAdmin) return null;

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "stats", label: "Overview", icon: LayoutDashboard },
    { id: "ads", label: "Ads", icon: Package },
    { id: "bids", label: "Bids", icon: Gavel },
    { id: "requests", label: "Requests", icon: FileText },
    { id: "users", label: "Users", icon: Users },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--canvas)" }}>
      {/* Header */}
      <div style={{ backgroundColor: "var(--ink)" }} className="px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="p-2 rounded-lg text-gray-400 hover:text-white transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <img src="/assets/logo.jpeg" alt="Mazadly Logo" className="h-8 w-auto" />
              <div>
                <div className="text-white font-bold">Admin Panel</div>
                <div className="text-xs" style={{ color: "var(--ink-3)" }}>Mazadly Control Center</div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-white text-sm font-semibold">{user.name}</div>
              <div className="text-xs" style={{ color: "var(--accent)" }}>Administrator</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors"
              style={{
                backgroundColor: activeTab === id ? "var(--ink)" : "white",
                color: activeTab === id ? "white" : "var(--ink-3)",
                border: "1px solid",
                borderColor: activeTab === id ? "var(--ink)" : "var(--line)",
              }}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          <button
            onClick={() => window.location.reload()}
            className="ml-auto p-2.5 rounded-xl border transition-colors hover:bg-gray-100"
            style={{ borderColor: "var(--line)", color: "var(--ink-3)" }}
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div>
          {activeTab === "stats" && <StatsTab token={user.token} />}
          {activeTab === "ads" && <AdsTab token={user.token} />}
          {activeTab === "bids" && <BidsTab token={user.token} />}
          {activeTab === "requests" && <RequestsTab token={user.token} />}
          {activeTab === "users" && <UsersTab token={user.token} currentUserId={user.id} />}
        </div>
      </div>
    </div>
  );
}
