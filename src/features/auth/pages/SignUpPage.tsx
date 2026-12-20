import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";

const MIN_PASSWORD = 8;

export function SignUpPage() {
  const { register, authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      setError("The two passwords do not match.");
      return;
    }
    if (form.password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }

    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The account could not be created.");
    }
  };

  return (
    <div className="mz-section">
      <div style={{ maxWidth: 420, margin: "0 auto" }}>
        <div className="mz-stack-2" style={{ marginBottom: "var(--s5)" }}>
          <h1 className="mz-h1">Create an account</h1>
          <p className="mz-small">Bid on auctions, list items for sale and post requests.</p>
        </div>

        <div className="mz-panel" style={{ padding: "var(--s5)" }}>
          {error && (
            <div className="mz-error" style={{ marginBottom: "var(--s4)" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mz-field">
              <label className="mz-label" htmlFor="name">
                Full name
              </label>
              <input
                id="name"
                className="mz-input"
                type="text"
                autoComplete="name"
                required
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Omar Walied"
              />
            </div>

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
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder={`At least ${MIN_PASSWORD} characters`}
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
              <div className="mz-help">At least {MIN_PASSWORD} characters.</div>
            </div>

            <div className="mz-field">
              <label className="mz-label" htmlFor="confirm">
                Confirm password
              </label>
              <input
                id="confirm"
                className="mz-input"
                type="password"
                autoComplete="new-password"
                required
                value={form.confirm}
                onChange={(event) => setForm((current) => ({ ...current, confirm: event.target.value }))}
                placeholder="Repeat the password"
              />
            </div>

            <button
              type="submit"
              className="mz-btn mz-btn--primary mz-btn--lg mz-btn--block"
              disabled={authLoading}
            >
              {authLoading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <hr className="mz-hair" style={{ margin: "var(--s4) 0" }} />

          <p className="mz-small" style={{ textAlign: "center" }}>
            Already have an account? <Link to="/sign-in" className="mz-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
