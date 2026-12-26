import { useEffect, useState } from "react";
import { followUser, searchProfiles, unfollowUser } from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import { useM } from "./moreText.js";
import { useS } from "./socialText.js";

export default function People({ onOpenProfile, onMessage }) {
  const s = useS();
  const m = useM();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const id = setTimeout(() => {
      searchProfiles(q.trim(), kind)
        .then((r) => {
          if (alive) {
            setItems(r);
            setError("");
          }
        })
        .catch((e) => alive && setError(e.message))
        .finally(() => alive && setLoading(false));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q, kind]);

  const toggle = async (p) => {
    const on = !p.is_following;
    setItems((cur) => cur.map((x) => (x.id === p.id ? { ...x, is_following: on } : x)));
    try {
      await (on ? followUser(p.id) : unfollowUser(p.id));
    } catch (e) {
      setItems((cur) => cur.map((x) => (x.id === p.id ? { ...x, is_following: !on } : x)));
      setError(e.message);
    }
  };

  return (
    <main className="social">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder={s.searchPlaceholder} aria-label={s.searchPlaceholder} />
      <div className="chips-row" style={{ marginTop: ".75rem" }}>
        {[["", s.tabAll], ["person", s.tabPeople], ["company", s.tabCompanies]].map(([k, label]) => (
          <button key={k} type="button" className={kind === k ? "chip on" : "chip"} onClick={() => setKind(k)}>
            {label}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!loading && items.length === 0 && <p className="muted">{s.noResults}</p>}

      {items.map((p) => (
        <div className="person" key={p.id}>
          <button type="button" className="plain" onClick={() => onOpenProfile(p.id)} aria-label={p.name}>
            <Avatar person={p} size={52} />
          </button>
          <div className="person-info">
            <button type="button" className="link" onClick={() => onOpenProfile(p.id)} dir="auto">{p.name}</button>
            <VerifiedMark on={p.verified} label={s.verified} />
            <div className="muted small" dir="auto">
              {p.kind === "company" ? s.company : s.person}{p.headline ? ` · ${p.headline}` : ""}
            </div>
          </div>
          <div className="person-btns">
            <button type="button" className="ghost" onClick={() => onMessage && onMessage(p.id)}>
              {m.messageBtn}
            </button>
            <button type="button" className={p.is_following ? "ghost" : ""} onClick={() => toggle(p)}>
              {p.is_following ? s.followingBtn : p.follows_me ? s.followBack : s.follow}
            </button>
          </div>
        </div>
      ))}
    </main>
  );
}