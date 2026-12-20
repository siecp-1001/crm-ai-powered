import { useEffect, useState } from "react";
import { clearToken, getMe, getToken, logout } from "./api.js";
import { I18nProvider, useI18n } from "./i18n.jsx";
import Login from "./Login.jsx";
import Home from "./Home.jsx";
import CRM from "./CRM.jsx";
import Dashboard from "./Dashboard.jsx";
import Assistant, { NAV_LABEL } from "./Assistant.jsx";

const PAGES = [
  { id: "dashboard", key: "navDashboard" },
  { id: "tasks", key: "navTasks" },
  { id: "crm", key: "navCrm" },
  { id: "assistant", label: NAV_LABEL },
];

function Shell() {
  const { t, lang, toggleLang } = useI18n();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [page, setPage] = useState("dashboard");

  useEffect(() => {
    if (!getToken()) return;
    getMe()
      .then(setUser)
      .catch(clearToken)
      .finally(() => setChecking(false));
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      clearToken();
      setUser(null);
    }
  };

  if (checking) return <div className="center muted">{t("loading")}</div>;
  if (!user) return <Login onLogin={setUser} />;

  return (
    <div className="shell">
      <header className="bar">
        <div className="bar-left">
          <strong className="brand">{t("brand")}</strong>
          <nav className="nav">
            {PAGES.map((p) => (
              <button
                key={p.id}
                className={page === p.id ? "tab active" : "tab"}
                onClick={() => setPage(p.id)}
              >
                {p.label ? p.label[lang] : t(p.key)}
              </button>
            ))}
          </nav>
        </div>
        <div className="bar-right">
          <span className="muted">{user.username}</span>
          <button className="ghost" onClick={toggleLang} aria-label={t("switchLangLabel")}>
            {t("switchLang")}
          </button>
          <button className="ghost" onClick={handleLogout}>{t("signOut")}</button>
        </div>
      </header>

      {page === "dashboard" && <Dashboard />}
      {page === "tasks" && <Home user={user} />}
      {page === "crm" && <CRM />}
      {page === "assistant" && <Assistant />}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <Shell />
    </I18nProvider>
  );
}