
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import BrandPanel from "../components/BrandPanel";
import API from "../services/api";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await API.post("/auth/signin", {
        email,
        password
      });

      navigate("/login-success");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to sign in. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <BrandPanel />

      <section className="form-panel">
        <div className="form-container">

          <div className="mobile-brand">
            <span className="mobile-logo">✦ SEMANTRA.</span>
          </div>

          <div className="form-heading">
            <div className="form-tag">WELCOME BACK</div>
            <h2>Sign in to your account<span>.</span></h2>
            <p>
              Your smarter product discovery experience starts here.
            </p>
          </div>

          <form onSubmit={handleLogin}>

            <div className="field-group">
              <label htmlFor="login-email">Email address</label>
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <div className="label-row">
                <label htmlFor="login-password">Password</label>
                <span className="muted-label">Keep it secure</span>
              </div>

              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button className="primary-button" disabled={loading}>
              <span>{loading ? "Signing in..." : "Sign in"}</span>
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="auth-switch">
            Don't have an account?
            <Link to="/register"> Create account</Link>
          </div>

          <div className="secure-note">
            <ShieldCheck size={15} />
            Your account information is protected.
          </div>

        </div>
      </section>
    </main>
  );
}
