import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";

export function SignUpPage() {
  const { register, authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    try {
      await register(form.name, form.email, form.password);
      navigate("/home", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <img src="/assets/logo.jpeg" alt="Mazadly Logo" className="h-16 w-auto" />
        </div>

        <div className="bg-white rounded-2xl shadow-lg border p-8" style={{ borderColor: "#E5E7EB" }}>
          <h1 className="text-2xl mb-1" style={{ color: "#0B192C", fontWeight: 800 }}>
            Create your account
          </h1>
          <p className="text-sm mb-6" style={{ color: "#8896AB" }}>
            Join Mazadly to buy, sell, and bid
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ backgroundColor: "#FEF2F2", color: "#DC2626" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: "#0B192C" }}>
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ahmed Mohamed"
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: "#0B192C" }}>
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: "#0B192C" }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Min 6 characters"
                  className="w-full px-4 py-3 rounded-xl border text-sm outline-none pr-10"
                  style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: "#0B192C" }}>
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={form.confirm}
                onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
                placeholder="Repeat password"
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                style={{ borderColor: "#E5E7EB", color: "#0B192C" }}
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-90 disabled:opacity-60 mt-2"
              style={{ backgroundColor: "#F59E0B", color: "#0B192C" }}
            >
              {authLoading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: "#8896AB" }}>
            Already have an account?{" "}
            <Link to="/sign-in" className="font-semibold" style={{ color: "#3B82F6" }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
