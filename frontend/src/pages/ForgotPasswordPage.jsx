import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { authAPI, extractErrorMessage } from "../services/api";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setSubmitting(true);
    try {
      const res = await authAPI.forgotPassword(email.trim());
      setResult(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="section-eyebrow">Account Recovery</div>
        <h1 className="font-display" style={{ fontSize: 30, marginBottom: 8 }}>
          Forgot your password?
        </h1>
        <p className="secondary text-sm" style={{ marginBottom: 24 }}>
          Enter the email linked to your account and we will issue a secure password reset token.
        </p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="alert alert-success" style={{ marginBottom: 16, flexDirection: "column", gap: 8 }}>
            <span className="row" style={{ gap: 8 }}>
              <CheckCircle2 size={18} />
              {result.message}
            </span>
            {result.reset_token && (
              <div style={{ fontSize: 12.5 }}>
                Development reset token:{" "}
                <Link
                  to={`/reset-password?token=${encodeURIComponent(result.reset_token)}`}
                  style={{ textDecoration: "underline", fontWeight: 700 }}
                >
                  Click here to reset password now
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          <div className="form-field">
            <label className="form-label" htmlFor="fp-email">
              Email Address
            </label>
            <input
              id="fp-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? "Sending..." : "Send Reset Instructions"}
          </button>
        </form>

        <p className="secondary text-sm" style={{ marginTop: 20, textAlign: "center" }}>
          Remembered it?{" "}
          <Link to="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>
            Back to Sign In
          </Link>
        </p>
      </div>
    </section>
  );
}
