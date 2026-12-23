import { DressIllustration, HeartIcon } from "../components/Icons";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AuthPage.css";

function AuthPage() {
  const { login, register } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const credentials = { username, password };

      if (isLogin) {
        await login(credentials);
      } else {
        await register(credentials);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-art"><DressIllustration size={84} /></div>
          <h1>Style<span>Sync.</span></h1>
          <p>Your personal AI fashion companion</p>
        </div>

        <div className="auth-heading">
          <span className="eyebrow">WELCOME TO STYLESYNC</span>
          <h2>{isLogin ? "Welcome Back!" : "Create Account"}</h2>
          <p>
            {isLogin
              ? "Sign in to continue your style journey."
              : "Create an account and discover your personal style."}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label>Username</label>
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            minLength={3}
            maxLength={50}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={isLogin ? undefined : 8}
            maxLength={128}
            required
          />

          {error && <div className="auth-error">{error}</div>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <div className="auth-switch">
          {isLogin
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
          >
            {isLogin ? "Sign Up" : "Sign In"}
          </button>
        </div>

        <div className="auth-footer">
          Made with <HeartIcon size={13} /> by StyleSync
        </div>
      </div>
    </div>
  );
}

export default AuthPage;
