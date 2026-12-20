import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, User, Mail, Lock, Eye, EyeOff, Save, Check } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";

export function AccountPage() {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    
    try {
      await updateProfile({ name: form.name, email: form.email });
      setSuccess("Profile updated successfully!");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    
    if (passwordForm.newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }
    
    setLoading(true);
    try {
      setError("Password change feature coming soon. Please contact support to change your password.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--canvas)" }}>
      {/* Header */}
      <div className="border-b bg-white" style={{ borderColor: "var(--line)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 flex items-center gap-4">
          <button
            onClick={() => navigate("/")}
            className="p-2 rounded-xl border transition-colors hover:bg-gray-50"
            style={{ borderColor: "var(--line)" }}
          >
            <ArrowLeft className="w-5 h-5" style={{ color: "var(--ink-2)" }} />
          </button>
          <div>
            <h1 style={{ color: "var(--ink)", fontWeight: 800, fontSize: "var(--t-20)" }}>Manage Account</h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--ink-3)" }}>
              Update your profile information and security settings
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        {error && (
          <div className="px-4 py-3 rounded-xl text-sm" style={{ backgroundColor: "var(--canvas)", color: "var(--danger)" }}>
            {error}
          </div>
        )}
        
        {success && (
          <div className="px-4 py-3 rounded-xl text-sm flex items-center gap-2" style={{ backgroundColor: "var(--canvas)", color: "var(--ok)" }}>
            <Check className="w-4 h-4" />
            {success}
          </div>
        )}

        {/* Profile Information */}
        <div className="bg-white rounded-2xl border p-8" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: "var(--canvas)" }}>
              <User className="w-5 h-5" style={{ color: "var(--ink-2)" }} />
            </div>
            <div>
              <h2 style={{ color: "var(--ink)", fontWeight: 700, fontSize: "var(--t-16)" }}>Profile Information</h2>
              <p className="text-sm" style={{ color: "var(--ink-3)" }}>Update your personal details</p>
            </div>
          </div>

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--ink)" }}>
                Full Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none transition-colors"
                style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--ink)" }}>
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--ink-3)" }} />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm outline-none transition-colors"
                  style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-bold transition-colors hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2 mt-4"
              style={{ backgroundColor: "var(--ink)", color: "white" }}
            >
              <Save className="w-4 h-4" />
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Security Settings */}
        <div className="bg-white rounded-2xl border p-8" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: "var(--canvas)" }}>
              <Lock className="w-5 h-5" style={{ color: "var(--accent)" }} />
            </div>
            <div>
              <h2 style={{ color: "var(--ink)", fontWeight: 700, fontSize: "var(--t-16)" }}>Security Settings</h2>
              <p className="text-sm" style={{ color: "var(--ink-3)" }}>Change your password</p>
            </div>
          </div>

          <form onSubmit={handlePasswordUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--ink)" }}>
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.current ? "text" : "password"}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border text-sm outline-none pr-10"
                  style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--ink)" }}>
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.new ? "text" : "password"}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border text-sm outline-none pr-10"
                  style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: "var(--ink)" }}>
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.confirm ? "text" : "password"}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border text-sm outline-none pr-10"
                  style={{ borderColor: "var(--line)", color: "var(--ink)" }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={true}
              className="w-full py-3 rounded-xl text-sm font-bold transition-colors hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2 mt-4"
              style={{ backgroundColor: "var(--line)", color: "var(--ink-3)", cursor: "not-allowed" }}
            >
              <Lock className="w-4 h-4" />
              Coming Soon
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
