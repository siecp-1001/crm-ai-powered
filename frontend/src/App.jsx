import { useEffect, useRef, useState } from "react";
import {
  clearToken, getChatUnread, getMe, getMyProfile, getNotifications, getToken, logout,
} from "./api.js";
import { I18nProvider, useI18n } from "./i18n.jsx";
import Avatar from "./Avatar.jsx";
import Icon from "./Icon.jsx";
import { LogoMark } from "./Logo.jsx";
import { useX } from "./shellText.js";
import Login from "./Login.jsx";
import Home from "./Home.jsx";
import CRM from "./CRM.jsx";
import Dashboard from "./Dashboard.jsx";
import Assistant, { NAV_LABEL as ASSISTANT_LABEL } from "./Assistant.jsx";
import Ads, { NAV_LABEL as ADS_LABEL } from "./Ads.jsx";
import Feed from "./Feed.jsx";
import People from "./People.jsx";
import ProfilePage from "./ProfilePage.jsx";
import Alerts from "./Alerts.jsx";
import Settings from "./Settings.jsx";
import Messages from "./Messages.jsx";
import Jobs from "./Jobs.jsx";
import PostJob from "./PostJob.jsx";

const MAIN = ["feed", "jobs", "postjob", "network"];

function MenuItem({ icon, label, code, chevron, onClick }) {
  return (
    <button type="button" role="menuitem" className="item" onClick={onClick}>
      <Icon name={icon} size={21} />
      <span>{label}</span>
      {code && <span className="code">{code}</span>}
      {chevron && <Icon name="chevron" size={18} className="chev" />}
    </button>
  );
}

function Shell() {
  const { t, lang, toggleLang } = useI18n();
  const x = useX();
  const [user, setUser] = useState(null);
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [page, setPage] = useState("feed");
  const [profileId, setProfileId] = useState(null);
  const [chatUser, setChatUser] = useState(null);
  const [editJob, setEditJob] = useState(null);
  const [unread, setUnread] = useState(0);
  const [msgUnread, setMsgUnread] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const hist = useRef([]);
  const moreRef = useRef(null);

  useEffect(() => {
    if (!getToken()) return;
    getMe()
      .then(setUser)
      .catch(clearToken)
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    getMyProfile().then((p) => alive && setMe(p)).catch(() => {});
    const tick = () => {
      getNotifications(true).then((r) => alive && setUnread(r.unread)).catch(() => {});
      getChatUnread().then((r) => alive && setMsgUnread(r.unread)).catch(() => {});
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [user]);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const down = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
    };
    const key = (e) => e.key === "Escape" && setMoreOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [moreOpen]);

  const go = (id, pid = null) => {
    hist.current.push({ page, profileId });
    if (hist.current.length > 30) hist.current.shift();
    setPage(id);
    setProfileId(pid);
    setMoreOpen(false);
    window.scrollTo(0, 0);
  };
  const goRoot = (id) => {
    hist.current = [];
    if (id === "postjob") setEditJob(null);
    setPage(id);
    setProfileId(null);
    setMoreOpen(false);
    window.scrollTo(0, 0);
  };
  const back = () => {
    const prev = hist.current.pop();
    setPage(prev ? prev.page : "feed");
    setProfileId(prev ? prev.profileId : null);
    window.scrollTo(0, 0);
  };
  const openProfile = (id) => go("profile", id);
  const openChat = (id) => {
    setChatUser(id);
    go("messages");
  };
  const startEditJob = (job) => {
    setEditJob(job);
    go("postjob");
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      clearToken();
      setUser(null);
      setMe(null);
      hist.current = [];
      setPage("feed");
      setProfileId(null);
      setChatUser(null);
      setMoreOpen(false);
    }
  };

  if (checking) return <div className="center muted">{t("loading")}</div>;
  if (!user) return <Login onLogin={setUser} />;

  const person = me || { name: user.first_name || user.username };
  const tools = [
    { id: "dashboard", icon: "chart", label: t("navDashboard") },
    { id: "tasks", icon: "tasks", label: t("navTasks") },
    { id: "crm", icon: "network", label: t("navCrm") },
    { id: "assistant", icon: "chat", label: ASSISTANT_LABEL[lang] },
    ...(user.is_staff ? [{ id: "ads", icon: "ads", label: ADS_LABEL[lang] }] : []),
  ];
  const nav = [
    { id: "feed", icon: "home", label: x.home },
    { id: "jobs", icon: "jobs", label: x.jobs },
    { id: "postjob", icon: "plus", label: x.postJob },
    { id: "network", icon: "network", label: x.network },
  ];
  const showBack = !MAIN.includes(page) && !["settings", "messages"].includes(page);

  return (
    <div className="rv-shell">
      <header className="rv-header">
        <div className="rv-bar">
          <button type="button" className="rv-logo" onClick={() => goRoot("feed")} aria-label="Recrova Talent">
            <LogoMark size={38} />
            <span>Recrova&nbsp;<span className="talent">Talent</span></span>
          </button>
          <button type="button" className="rv-search" onClick={() => goRoot("network")} aria-label={x.search}>
            <Icon name="search" size={20} /><span className="label">{x.search}</span>
          </button>
          <span className="rv-spacer" />
          <button type="button" className="rv-ibtn" aria-label={x.messages}
            onClick={() => { setChatUser(null); go("messages"); }}>
            <Icon name="chat" size={21} />
            {msgUnread > 0 && <span className="dot">{msgUnread}</span>}
          </button>
          <button type="button" className="rv-ibtn" aria-label={x.alerts} onClick={() => go("alerts")}>
            <Icon name="bell" size={21} />
            {unread > 0 && <span className="dot">{unread}</span>}
          </button>
          <button type="button" className="rv-ibtn avatar-btn" aria-label={x.profile} onClick={() => go("profile")}>
            <Avatar person={person} size={40} />
          </button>
          <div className="rv-more-wrap" ref={moreRef}>
            <button type="button" className="rv-ibtn dark" aria-label={x.menu} aria-haspopup="menu"
              aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
              <Icon name="dots" size={20} />
            </button>
            {moreOpen && (
              <div className="rv-more" role="menu">
                <div className="rv-more-head">
                  <button type="button" className="plain" onClick={() => go("profile")} aria-label={x.profile}>
                    <Avatar person={person} size={64} />
                  </button>
                  <div className="rv-more-who">
                    <b dir="auto">{person.name}</b>
                    <button type="button" className="rv-link" onClick={() => go("profile")}>{x.viewProfile}</button>
                  </div>
                </div>
                <MenuItem icon="user" label={x.profile} chevron onClick={() => go("profile")} />
                <MenuItem icon="settings" label={x.settings} chevron onClick={() => go("settings")} />
                <MenuItem icon="save" label={x.savedItems} onClick={() => go("saved")} />
                <MenuItem icon="globe" label={x.otherLang} code={x.otherLangCode}
                  onClick={() => { toggleLang(); setMoreOpen(false); }} />
                <p className="rv-more-h">{x.tools}</p>
                {tools.map((tl) => (
                  <MenuItem key={tl.id} icon={tl.icon} label={tl.label} onClick={() => go(tl.id)} />
                ))}
                <button type="button" className="rv-logout" role="menuitem" onClick={handleLogout}>
                  <Icon name="logout" size={21} /><span>{x.logout}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className={page === "messages" ? "rv-page tight" : "rv-page"}>
        {showBack && (
          <div className="rv-backrow">
            <button type="button" className="rv-back" onClick={back}>
              <Icon name="arrow" size={18} />{x.back}
            </button>
          </div>
        )}

        {page === "feed" && <Feed key="feed" me={me} onOpenProfile={openProfile} onGo={go} />}
        {page === "saved" && <Feed key="saved" me={me} savedOnly onOpenProfile={openProfile} onGo={go} />}
        {page === "network" && <People onOpenProfile={openProfile} onMessage={openChat} />}
        {page === "alerts" && <Alerts onOpenProfile={openProfile} onRead={() => setUnread(0)} />}
        {page === "profile" && (
          <ProfilePage key={profileId || "me"} userId={profileId} onOpenProfile={openProfile}
            onSaved={(p) => setMe(p)} onMessage={openChat} />
        )}
        {page === "settings" && (
          <Settings me={me} user={user} onBack={back} onEditProfile={() => go("profile")} />
        )}
        {page === "messages" && (
          <Messages key={chatUser || "list"} startWith={chatUser} onOpenProfile={openProfile} onUnread={setMsgUnread} />
        )}
        {page === "jobs" && (
          <Jobs onOpenProfile={openProfile} onMessage={openChat} onEditJob={startEditJob}
            onPostJob={() => goRoot("postjob")} />
        )}
        {page === "postjob" && (
          <PostJob key={editJob?.id || "new"} me={me} job={editJob}
            onDone={() => { setEditJob(null); goRoot("jobs"); }} />
        )}
        {page === "dashboard" && <Dashboard />}
        {page === "tasks" && <Home user={user} />}
        {page === "crm" && <CRM />}
        {page === "assistant" && <Assistant />}
        {page === "ads" && user.is_staff && <Ads />}
      </div>

      {MAIN.includes(page) && (
        <nav className="rv-nav" aria-label="Main">
          {nav.map((n) => (
            <button key={n.id} type="button" className={page === n.id ? "on" : ""}
              aria-current={page === n.id ? "page" : undefined} onClick={() => goRoot(n.id)}>
              <Icon name={n.icon} size={23} /><span>{n.label}</span>
            </button>
          ))}
        </nav>
      )}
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