import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { authAPI, extractErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    token: searchParams.get("token") || "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.new_password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await authAPI.resetPassword(form);
      showToast("Password reset successfully. Please sign in.", "success");
      navigate("/login");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="section-eyebrow">Reset Password</div>
        <h1 className="font-display" style={{ fontSize: 30, marginBottom: 8 }}>
          Choose a new password
        </h1>
        <p className="secondary text-sm" style={{ marginBottom: 24 }}>
          Enter your reset token and set a strong new password for your Velora account.
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          <div className="form-field">
            <label className="form-label" htmlFor="rp-token">
              Reset Token
            </label>
            <input
              id="rp-token"
              className="input"
              value={form.token}
              onChange={(e) => setForm({ ...form, token: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="rp-new">
              New Password
            </label>
            <input
              id="rp-new"
              type="password"
              className="input"
              minLength={6}
              value={form.new_password}
              onChange={(e) => setForm({ ...form, new_password: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="rp-confirm">
              Confirm New Password
            </label>
            <input
              id="rp-confirm"
              type="password"
              className="input"
              minLength={6}
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? "Updating..." : "Reset Password"}
          </button>
        </form>

        <p className="secondary text-sm" style={{ marginTop: 20, textAlign: "center" }}>
          <Link to="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>
            Back to Sign In
          </Link>
        </p>
      </div>
    </section>
  );
}
