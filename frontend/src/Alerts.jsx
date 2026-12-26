import { useEffect, useState } from "react";
import { getNotifications, markNotificationsRead } from "./api.js";
import Avatar from "./Avatar.jsx";
import { useI18n } from "./i18n.jsx";
import { useM } from "./moreText.js";
import { timeAgo } from "./socialText.js";

const KEYS = {
  like: "alertLike", comment: "alertComment", repost: "alertRepost",
  follow: "alertFollow", application: "alertApply",
};

export default function Alerts({ onOpenProfile, onRead }) {
  const s = useM();
  const { locale } = useI18n();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getNotifications()
      .then((r) => {
        setItems(r.items);
        if (r.unread > 0) markNotificationsRead().then(onRead).catch(() => {});
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <main className="social"><p className="error" role="alert">{error}</p></main>;
  if (!items) return <main className="social"><p className="muted">{s.loading}</p></main>;

  return (
    <main className="social">
      {items.length === 0 && <p className="muted">{s.noAlerts}</p>}
      {items.map((n) => (
        <button type="button" key={n.id} className={n.read ? "alert-row" : "alert-row fresh"}
          onClick={() => n.actor && onOpenProfile(n.actor.id)}>
          <Avatar person={n.actor} size={40} />
          <span className="alert-text">
            <span dir="auto">{(s[KEYS[n.kind]] || "{name}").replace("{name}", n.actor?.name || "")}</span>
            <span className="muted small">{timeAgo(n.created_at, locale)}</span>
          </span>
        </button>
      ))}
    </main>
  );
}