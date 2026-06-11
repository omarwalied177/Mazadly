import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";

export function SignInPage() {
  const { login, authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await login(form.email, form.password);
      navigate(from === "/" ? "/home" : from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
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
            Welcome back
          </h1>
          <p className="text-sm mb-6" style={{ color: "#8896AB" }}>
            Sign in to your Mazadly account
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ backgroundColor: "#FEF2F2", color: "#DC2626" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all"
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
                  placeholder="••••••••"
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

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-90 disabled:opacity-60 mt-2"
              style={{ backgroundColor: "#0B192C", color: "white" }}
            >
              {authLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: "#8896AB" }}>
            Don't have an account?{" "}
            <Link to="/sign-up" className="font-semibold" style={{ color: "#3B82F6" }}>
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
