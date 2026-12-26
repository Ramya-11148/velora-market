import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, AlertCircle, ArrowLeft } from "lucide-react";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useToast } from "../context/ToastContext";

export function AdminLoginPage() {
  const { adminLogin, isAdminAuthenticated, loading } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isAdminAuthenticated) {
      navigate("/admin", { replace: true });
    }
  }, [loading, isAdminAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.email.trim() || !form.password) {
      setError("Please enter your administrator email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await adminLogin(form.email.trim(), form.password);
      showToast("Signed in to Velora Admin Portal.", "success");
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid administrator email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="auth-page"
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 48%, #1d4ed8 100%)",
      }}
    >
      <div className="auth-card">
        <div className="row" style={{ gap: 10, marginBottom: 14 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: "var(--primary-soft)",
              color: "var(--primary)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShieldCheck size={21} />
          </div>
          <div>
            <div className="section-eyebrow" style={{ marginBottom: 0 }}>
              Restricted Portal
            </div>
            <h1 className="font-display" style={{ fontSize: 26 }}>
              Admin Sign In
            </h1>
          </div>
        </div>
        <p className="secondary text-sm" style={{ marginBottom: 22 }}>
          Manage Velora products, partner restaurants, menus, orders, and customer accounts.
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          <div className="form-field">
            <label className="form-label" htmlFor="adm-email">
              Administrator Email
            </label>
            <input
              id="adm-email"
              type="email"
              className="input"
              placeholder="admin@yourdomain.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="adm-pass">
              Password
            </label>
            <input
              id="adm-pass"
              type="password"
              className="input"
              placeholder="Enter admin password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn btn-dark btn-lg btn-block" disabled={submitting}>
            {submitting ? "Verifying..." : "Enter Admin Dashboard"}
          </button>
        </form>

        <p className="muted text-xs" style={{ marginTop: 18, textAlign: "center" }}>
          Secure JWT administrator access · Authorized personnel only.
        </p>

        <Link
          to="/"
          className="row text-sm secondary"
          style={{ marginTop: 18, justifyContent: "center", gap: 6 }}
        >
          <ArrowLeft size={14} /> Return to storefront
        </Link>
      </div>
    </section>
  );
}
