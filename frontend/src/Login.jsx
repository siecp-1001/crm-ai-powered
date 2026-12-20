import { useState } from "react";
import { login, setToken } from "./api.js";
import { useI18n } from "./i18n.jsx";

export default function Login({ onLogin }) {
  const { t, toggleLang } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { token, user } = await login(username, password);
      setToken(token);
      onLogin(user);
    } catch (err) {
      setError(
        err.message === "Wrong username or password." ? t("wrongLogin") : err.message
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="center">
      <button
        type="button"
        className="ghost lang-float"
        onClick={toggleLang}
        aria-label={t("switchLangLabel")}
      >
        {t("switchLang")}
      </button>

      <form className="panel signin" onSubmit={submit}>
        <div>
          <span className="brand">{t("brand")}</span>
          <h1>{t("signIn")}</h1>
          <p className="muted lead">{t("loginLead")}</p>
        </div>
        <label>
          {t("username")}
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </label>
        <label>
          {t("password")}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? t("signingIn") : t("signIn")}</button>
      </form>
    </main>
  );
}