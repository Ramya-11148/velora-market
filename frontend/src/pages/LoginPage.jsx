import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../services/api";

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.email.trim() || !form.password) {
      setError("Please enter both your email address and password.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(form.email.trim(), form.password);
      showToast(`Welcome back, ${user.full_name.split(" ")[0]}!`, "success");
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="section-eyebrow">Welcome back</div>
        <h1 className="font-display" style={{ fontSize: 32, marginBottom: 8 }}>
          Sign in to Velora
        </h1>
        <p className="secondary text-sm" style={{ marginBottom: 24 }}>
          Access your cart, track orders, and manage saved delivery addresses.
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          <div className="form-field">
            <label className="form-label" htmlFor="login-email">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className="form-field">
            <div className="row-between">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <Link
                to="/forgot-password"
                style={{ fontSize: 12.5, fontWeight: 600, color: "var(--primary)" }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign In"}
            <ArrowRight size={16} />
          </button>
        </form>

        <div
          className="alert alert-info"
          style={{ marginTop: 20, fontSize: 12.5, flexDirection: "column", gap: 4 }}
        >
          <strong>Demo customer account:</strong>
          <span>Email: maya@example.com · Password: Customer@123</span>
        </div>

        <p className="secondary text-sm" style={{ marginTop: 20, textAlign: "center" }}>
          New to Velora?{" "}
          <Link to="/register" style={{ color: "var(--primary)", fontWeight: 700 }}>
            Create an account
          </Link>
        </p>
        <p className="muted text-xs" style={{ marginTop: 10, textAlign: "center" }}>
          Administrator?{" "}
          <Link to="/admin/login" style={{ color: "var(--ink)", fontWeight: 600 }}>
            Sign in to Admin Portal
          </Link>
        </p>
      </div>
    </section>
  );
}
