
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import BrandPanel from "../components/BrandPanel";
import API from "../services/api";

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await API.post("/auth/signup", {
        username,
        email,
        password
      });

      navigate("/login", {
        state: { registered: true }
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to create your account. Please try again."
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
            <div className="form-tag">GET STARTED</div>
            <h2>Create your account<span>.</span></h2>
            <p>
              Join us and experience a smarter way to discover products.
            </p>
          </div>

          <form onSubmit={handleRegister}>

            <div className="field-group">
              <label htmlFor="register-username">Username</label>
              <div className="input-wrapper">
                <User size={18} />
                <input
                  id="register-username"
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="register-email">Email address</label>
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  id="register-email"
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
              <label htmlFor="register-password">Password</label>
              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="confirm-password">Confirm password</label>
              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button className="primary-button" disabled={loading}>
              <span>{loading ? "Creating account..." : "Create account"}</span>
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="auth-switch">
            Already have an account?
            <Link to="/login"> Sign in</Link>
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
