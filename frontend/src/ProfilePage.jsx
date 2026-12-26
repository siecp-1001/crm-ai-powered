import { useEffect, useState } from "react";
import { followUser, getMyProfile, getPosts, getProfile, unfollowUser, updateMyProfile } from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import PostCard from "./PostCard.jsx";
import { useM } from "./moreText.js";
import { useS } from "./socialText.js";

export default function ProfilePage({ userId, onOpenProfile, onSaved, onMessage }) {
  const s = useS();
  const m = useM();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setProfile(null);
    setPosts([]);
    setError("");
    setEditing(false);
    (userId ? getProfile(userId) : getMyProfile())
      .then(async (p) => {
        if (!alive) return;
        setProfile(p);
        const r = await getPosts({ author: p.id });
        if (alive) setPosts(r.results);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [userId]);

  const startEdit = () => {
    setForm({
      name: profile.name, headline: profile.headline, location: profile.location,
      about: profile.about, open_to_work: profile.open_to_work,
    });
    setAvatarFile(null);
    setRemoveAvatar(false);
    setEditing(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("headline", form.headline.trim());
      fd.append("location", form.location.trim());
      fd.append("about", form.about.trim());
      fd.append("open_to_work", form.open_to_work ? "true" : "false");
      if (avatarFile) fd.append("avatar", avatarFile);
      if (removeAvatar && !avatarFile) fd.append("remove_avatar", "1");
      const saved = await updateMyProfile(fd);
      setProfile(saved);
      if (onSaved) onSaved(saved);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleFollow = async () => {
    const on = !profile.is_following;
    setProfile({ ...profile, is_following: on, followers: profile.followers + (on ? 1 : -1) });
    try {
      await (on ? followUser(profile.id) : unfollowUser(profile.id));
    } catch (err) {
      setProfile(profile);
      setError(err.message);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (error && !profile) return <main className="social"><p className="error" role="alert">{error}</p></main>;
  if (!profile) return <main className="social"><p className="muted">{s.loading}</p></main>;

  return (
    <main className="social">
      {!editing ? (
        <section className="profile-head">
          <Avatar person={profile} size={96} />
          <div className="profile-info">
            <h1 dir="auto">{profile.name}<VerifiedMark on={profile.verified} label={s.verified} /></h1>
            {profile.headline && <p dir="auto">{profile.headline}</p>}
            <p className="muted small">
              {profile.kind === "company" ? s.company : s.person}
              {profile.location ? ` · ${profile.location}` : ""}
              {profile.open_to_work ? ` · ${s.openToWork}` : ""}
            </p>
            <p className="muted small">
              <b>{profile.followers}</b> {s.followers} · <b>{profile.following}</b> {s.followingLabel}
            </p>
            {profile.about && <p className="post-body" dir="auto">{profile.about}</p>}
            {profile.is_me ? (
              <button type="button" onClick={startEdit}>{s.editProfile}</button>
            ) : (
              <div className="composer-bar">
                <button type="button" className={profile.is_following ? "ghost" : ""} onClick={toggleFollow}>
                  {profile.is_following ? s.followingBtn : profile.follows_me ? s.followBack : s.follow}
                </button>
                <button type="button" className="ghost" onClick={() => onMessage && onMessage(profile.id)}>
                  {m.messageBtn}
                </button>
              </div>
            )}
          </div>
        </section>
      ) : (
        <form className="profile-form" onSubmit={save}>
          <h1>{s.editProfile}</h1>
          <div className="row-gap">
            <Avatar person={removeAvatar ? { ...profile, avatar: null } : profile} size={72} />
            <div>
              <label>
                {s.changePhoto}
                <input type="file" accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => { setAvatarFile(e.target.files[0] || null); setRemoveAvatar(false); }} />
              </label>
              {profile.avatar && (
                <button type="button" className="ghost" onClick={() => { setRemoveAvatar(true); setAvatarFile(null); }}>
                  {s.removeAvatar}
                </button>
              )}
            </div>
          </div>
          <label>{s.name}<input value={form.name} onChange={set("name")} maxLength={120} required dir="auto" /></label>
          <label>{s.headline}<input value={form.headline} onChange={set("headline")} maxLength={160} dir="auto" /></label>
          <label>{s.location}<input value={form.location} onChange={set("location")} maxLength={120} dir="auto" /></label>
          <label>{s.about}<textarea value={form.about} onChange={set("about")} rows={5} maxLength={3000} dir="auto" /></label>
          {profile.kind === "person" && (
            <label className="check">
              <input type="checkbox" checked={form.open_to_work}
                onChange={(e) => setForm({ ...form, open_to_work: e.target.checked })} />
              {s.openToWork}
            </label>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="composer-bar">
            <button disabled={busy}>{s.saveBtn}</button>
            <button type="button" className="ghost" onClick={() => setEditing(false)}>{s.cancel}</button>
          </div>
        </form>
      )}

      {!editing && (
        <>
          <h2>{s.postsTitle}</h2>
          {posts.length === 0 && <p className="muted">{s.noPostsProfile}</p>}
          {posts.map((p) => (
            <PostCard key={p.id} post={p} onOpenProfile={onOpenProfile}
              onChange={(np) => setPosts((cur) => cur.map((x) => (x.id === np.id ? np : x)))}
              onDeleted={(id) => setPosts((cur) => cur.filter((x) => x.id !== id))} />
          ))}
        </>
      )}
    </main>
  );
}