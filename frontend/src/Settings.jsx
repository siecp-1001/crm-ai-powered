import { useState } from "react";
import { changePassword, getBlocks, setToken, unblockUser } from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import Icon from "./Icon.jsx";
import { useM } from "./moreText.js";
import { getTheme, setTheme } from "./theme.js";

export default function Settings({ me, user, onBack, onEditProfile }) {
  const x = useM();
  const [view, setView] = useState("list");
  const [theme, setThemeState] = useState(getTheme());
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState({ text: "", ok: false });
  const [busy, setBusy] = useState(false);
  const [blocks, setBlocks] = useState(null);

  const rows = [
    ["complete", x.setComplete], ["account", x.setAccount], ["security", x.setSecurity],
    ["privacy", x.setPrivacy], ["appearance", x.setAppearance], ["blocked", x.setBlocked],
    ["contact", x.setContact], ["help", x.setHelp],
  ];
  const titles = Object.fromEntries(rows);

  const open = (key) => {
    if (key === "complete") return onEditProfile();
    setMsg({ text: "", ok: false });
    if (key === "blocked") {
      setBlocks(null);
      getBlocks().then(setBlocks).catch((e) => setMsg({ text: e.message, ok: false }));
    }
    setView(key);
  };

  const unblock = async (id) => {
    try {
      await unblockUser(id);
      setBlocks((cur) => cur.filter((b) => b.id !== id));
    } catch (e) {
      setMsg({ text: e.message, ok: false });
    }
  };

  const chooseTheme = (mode) => {
    setTheme(mode);
    setThemeState(mode);
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    if (next.length < 8) return setMsg({ text: x.passMin, ok: false });
    if (next !== again) return setMsg({ text: x.passMismatch, ok: false });
    setBusy(true);
    try {
      const r = await changePassword(cur, next);
      setToken(r.token);
      setCur("");
      setNext("");
      setAgain("");
      setMsg({ text: x.passChanged, ok: true });
    } catch (err) {
      setMsg({ text: err.message, ok: false });
    } finally {
      setBusy(false);
    }
  };

  const themes = [["light", x.themeLight], ["dark", x.themeDark], ["system", x.themeSystem]];

  return (
    <div className="rv-wide">
      <div className="rv-backrow">
        <button type="button" className="rv-back" onClick={view === "list" ? onBack : () => setView("list")}>
          <Icon name="arrow" size={18} />{x.back}
        </button>
      </div>

      <section className="rv-settings">
        {view === "list" && (
          <>
            <div className="rv-set-head">
              <Avatar person={me} size={64} />
              <div>
                <b dir="auto">{me?.name || user.username}</b>
                <div className="muted small" dir="ltr">{user.email || user.username}</div>
              </div>
            </div>
            {rows.map(([key, label]) => (
              <button key={key} type="button" className="rv-setrow" onClick={() => open(key)}>
                <span>{label}</span>
                <Icon name="chevron" size={18} className="chev" />
              </button>
            ))}
          </>
        )}

        {view !== "list" && <h2 className="rv-set-title">{titles[view]}</h2>}

        {view === "account" && (
          <dl className="rv-facts">
            <dt>{x.accountEmail}</dt><dd dir="ltr">{user.email || user.username}</dd>
            <dt>{x.accountType}</dt><dd>{me?.kind === "company" ? x.company : x.person}</dd>
          </dl>
        )}

        {view === "security" && (
          <form className="rv-set-form" onSubmit={submitPassword}>
            <label>{x.curPass}
              <input type="password" value={cur} onChange={(e) => setCur(e.target.value)}
                autoComplete="current-password" required />
            </label>
            <label>{x.newPass}
              <input type="password" value={next} onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password" minLength={8} required />
            </label>
            <label>{x.confirmPass}
              <input type="password" value={again} onChange={(e) => setAgain(e.target.value)}
                autoComplete="new-password" required />
            </label>
            <p className="muted small">{x.passNote}</p>
            {msg.text && <p className={msg.ok ? "ok" : "error"} role="status">{msg.text}</p>}
            <button disabled={busy}>{x.changePass}</button>
          </form>
        )}

        {view === "appearance" && (
          <div role="radiogroup" aria-label={x.setAppearance} className="rv-radios">
            {themes.map(([mode, label]) => (
              <button key={mode} type="button" role="radio" aria-checked={theme === mode}
                className={theme === mode ? "rv-setrow on" : "rv-setrow"} onClick={() => chooseTheme(mode)}>
                <span>{label}</span>
                <span aria-hidden="true">{theme === mode ? "●" : "○"}</span>
              </button>
            ))}
            <p className="muted small">{x.themeNote}</p>
          </div>
        )}

        {view === "blocked" && (
          <div className="rv-radios">
            {msg.text && <p className="error" role="alert">{msg.text}</p>}
            {blocks && blocks.length === 0 && <p className="muted">{x.noBlocked}</p>}
            {(blocks || []).map((b) => (
              <div className="applicant" key={b.id}>
                <Avatar person={b} size={42} />
                <div className="info"><b dir="auto">{b.name}</b><VerifiedMark on={b.verified} label={x.verified} /></div>
                <button type="button" className="ghost" onClick={() => unblock(b.id)}>{x.unblockPerson}</button>
              </div>
            ))}
          </div>
        )}

        {["privacy", "contact", "help"].includes(view) && <p className="muted">{x.soonText}</p>}
      </section>
    </div>
  );
}