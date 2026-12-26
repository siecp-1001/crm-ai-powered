import { useState } from "react";
import { login, register, setToken } from "./api.js";
import { useI18n } from "./i18n.jsx";

const TEXT = {
  en: {
    tabLogin: "Sign in", tabRegister: "Create account", emailOrUser: "Email or username",
    email: "Email", kind: "I am a", person: "Person looking for work", company: "Company hiring",
    fullName: "Full name", companyName: "Company name", creating: "Creating account…",
    create: "Create account", hintPassword: "At least 8 characters.",
  },
  ar: {
    tabLogin: "تسجيل الدخول", tabRegister: "إنشاء حساب", emailOrUser: "البريد الإلكتروني أو اسم المستخدم",
    email: "البريد الإلكتروني", kind: "أنا", person: "شخص يبحث عن عمل", company: "شركة توظّف",
    fullName: "الاسم الكامل", companyName: "اسم الشركة", creating: "جارٍ إنشاء الحساب…",
    create: "إنشاء الحساب", hintPassword: "8 أحرف على الأقل.",
  },
};

export default function Login({ onLogin }) {
  const { t, lang, toggleLang } = useI18n();
  const x = TEXT[lang] || TEXT.en;
  const [mode, setMode] = useState("login");
  const [kind, setKind] = useState("person");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const id = username.includes("@") ? username.trim().toLowerCase() : username.trim();
      const res = mode === "login"
        ? await login(id, password)
        : await register(kind, name.trim(), id, password);
      setToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setError(err.message === "Wrong username or password." ? t("wrongLogin") : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="center">
      <button type="button" className="ghost lang-float" onClick={toggleLang} aria-label={t("switchLangLabel")}>
        {t("switchLang")}
      </button>

      <form className="panel signin" onSubmit={submit}>
        <div>
          <span className="brand">{t("brand")}</span>
          <h1>{mode === "login" ? x.tabLogin : x.tabRegister}</h1>
          <p className="muted lead">{t("loginLead")}</p>
        </div>

        <div className="subtabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "login"}
            className={mode === "login" ? "tab active" : "tab"} onClick={() => setMode("login")}>{x.tabLogin}</button>
          <button type="button" role="tab" aria-selected={mode === "register"}
            className={mode === "register" ? "tab active" : "tab"} onClick={() => setMode("register")}>{x.tabRegister}</button>
        </div>

        {mode === "register" && (
          <>
            <label>
              {x.kind}
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="person">{x.person}</option>
                <option value="company">{x.company}</option>
              </select>
            </label>
            <label>
              {kind === "company" ? x.companyName : x.fullName}
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required dir="auto" />
            </label>
          </>
        )}

        <label>
          {mode === "login" ? x.emailOrUser : x.email}
          <input
            type={mode === "register" ? "email" : "text"}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </label>
        <label>
          {t("password")}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            required
          />
          {mode === "register" && <span className="small muted">{x.hintPassword}</span>}
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>
          {busy ? (mode === "login" ? t("signingIn") : x.creating) : (mode === "login" ? x.tabLogin : x.create)}
        </button>
      </form>
    </main>
  );
}