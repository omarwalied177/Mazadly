import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";

export function SignInPage() {
  const { login, authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await login(form.email, form.password);
      navigate(from || "/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    }
  };

  return (
    <div className="mz-section">
      <div style={{ maxWidth: 420, margin: "0 auto" }}>
        <div className="mz-stack-2" style={{ marginBottom: "var(--s5)" }}>
          <h1 className="mz-h1">Sign in</h1>
          <p className="mz-small">
            {from ? "Sign in to continue where you left off." : "Sign in to bid, sell or post a request."}
          </p>
        </div>

        <div className="mz-panel" style={{ padding: "var(--s5)" }}>
          {error && (
            <div className="mz-error" style={{ marginBottom: "var(--s4)" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mz-field">
              <label className="mz-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="mz-input"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="you@example.com"
              />
            </div>

            <div className="mz-field">
              <label className="mz-label" htmlFor="password">
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="password"
                  className="mz-input"
                  style={{ paddingRight: 40 }}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder="Your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 4,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: 0,
                    color: "var(--ink-3)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 36,
                    height: 36,
                    borderRadius: 4,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block"
              disabled={authLoading}
            >
              {authLoading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <hr className="mz-hair" style={{ margin: "var(--s4) 0" }} />

          <p className="mz-small" style={{ textAlign: "center" }}>
            New to Mazadly? <Link to="/sign-up" className="mz-link">Create an account</Link>
          </p>
        </div>

        <p className="mz-micro" style={{ textAlign: "center", marginTop: "var(--s4)" }}>
          <Link to="/marketplace" className="mz-link--quiet">
            Continue browsing without an account
          </Link>
        </p>
      </div>
    </div>
  );
}
