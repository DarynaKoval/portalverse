import { SyntheticEvent, useState } from "react";
import { useNavigate } from "react-router";
import { Frame, Icon, Scene } from "../../app/ui";
import { saveSession } from "../../app/session";

export default function Login() {
  const [register, setRegister] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [admin, setAdmin] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    try {
      event.preventDefault();
      setMessage("");
      setError("");

      const formData = new FormData(event.currentTarget);
      const data = Object.fromEntries(formData.entries());

      const response = await fetch(
        `${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/auth/${register ? "register" : "login"}`,
        {
          method: "POST",
          body: JSON.stringify(data),
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const result = await response.json();

      if (!response.ok)
        throw new Error(result.message || "Authentication failed.");
      if (!register) {
        saveSession(result.token, result.user);
        setAdmin(Boolean(result.user?.isAdmin));
        setMessage("Login successful. Your session is active.");
        navigate("/profile");
      } else {
        setRegister(false);
        setMessage("Account created. You can now log in.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-visual">
        <Scene tone="green" />
        <div>
          <span>MEMBER UPLINK</span>
          <h1>
            Your portal
            <br />
            is waiting.
          </h1>
          <p>
            Save favorites, track episodes, and share your creations with the
            crew.
          </p>
        </div>
      </div>
      <Frame className="auth-card">
        <div className="auth-tabs">
          <button
            className={!register ? "active" : ""}
            onClick={() => setRegister(false)}
          >
            Log in
          </button>
          <button
            className={register ? "active" : ""}
            onClick={() => setRegister(true)}
          >
            Register
          </button>
        </div>
        <span className="auth-kicker">
          {register ? "CREATE CREW ID" : "WELCOME BACK, TRAVELER"}
        </span>
        <h2>{register ? "Join the archive" : "Restore your signal"}</h2>
        <form onSubmit={handleSubmit}>
          <label>
            YOUR NAME
            <input type="text" name="name" placeholder="John Doe" required />
          </label>
          <label>
            PASSWORD
            <input
              type="password"
              name="password"
              placeholder="••••••••••••"
              minLength={8}
              required
            />
          </label>
          {register && (
            <label>
              REPEAT PASSWORD
              <input
                type="password"
                name="repeatPassword"
                placeholder="••••••••••••"
                minLength={8}
                required
              />
            </label>
          )}
          <button className="cta" type="submit">
            {register ? "Create crew ID" : "Enter the portal"}{" "}
            <Icon name="arrow" />
          </button>
        </form>
        {message && <p className="auth-success">{message}</p>}
        {admin && (
          <a className="admin-login-link" href="/admin">
            Open administration panel →
          </a>
        )}
        {error && <p className="auth-error">{error}</p>}
        <p className="auth-note">
          By continuing, you agree to the archive protocol and community
          guidelines.
        </p>
      </Frame>
    </section>
  );
}
